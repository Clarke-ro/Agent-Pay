#![no_std]
//! AgentPay escrow (BUILD.md §7.3) + on-chain "credit passport" counters.
//!
//! Funds for an order sit in this contract until the buyer (or admin) confirms
//! delivery, the deadline passes, or the admin refunds. Every release bumps the
//! seller's on-chain stats (orders completed, volume) — a tamper-proof sales
//! record a lender can read.
use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, BytesN,
    Env,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    OrderExists = 3,
    OrderNotFound = 4,
    BadStatus = 5,
    InsufficientDeposit = 6,
    NotExpired = 7,
    BadAmount = 8,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Status {
    Open,
    Released,
    Refunded,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Order {
    pub buyer: Address,
    pub seller_id: BytesN<32>,
    pub amount: i128,
    pub created_at: u64,
    pub deadline: u64,
    pub status: Status,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq, Default)]
pub struct SellerStats {
    pub orders_completed: u32,
    pub volume: i128,
    pub last_release: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub admin: Address,
    pub usdc: Address,
    pub payout: Address,
    pub timeout_secs: u64,
}

#[contracttype]
pub enum Key {
    Config,
    TotalLocked,
    Order(BytesN<32>),
    Seller(BytesN<32>),
}

#[contractevent(topics = ["order_opened"])]
pub struct OrderOpened {
    #[topic]
    pub order_id: BytesN<32>,
    pub amount: i128,
}

#[contractevent(topics = ["order_released"])]
pub struct OrderReleased {
    #[topic]
    pub order_id: BytesN<32>,
    pub amount: i128,
    pub orders_completed: u32,
}

#[contractevent(topics = ["order_refunded"])]
pub struct OrderRefunded {
    #[topic]
    pub order_id: BytesN<32>,
    pub amount: i128,
}

const DAY_LEDGERS: u32 = 17_280;

#[contract]
pub struct Escrow;

fn cfg(e: &Env) -> Result<Config, Error> {
    e.storage().instance().get(&Key::Config).ok_or(Error::NotInitialized)
}
fn locked(e: &Env) -> i128 {
    e.storage().instance().get(&Key::TotalLocked).unwrap_or(0)
}
fn set_locked(e: &Env, v: i128) {
    e.storage().instance().set(&Key::TotalLocked, &v);
}
fn bump(e: &Env) {
    e.storage().instance().extend_ttl(30 * DAY_LEDGERS, 90 * DAY_LEDGERS);
}
fn load(e: &Env, id: &BytesN<32>) -> Result<Order, Error> {
    e.storage().persistent().get(&Key::Order(id.clone())).ok_or(Error::OrderNotFound)
}
fn save(e: &Env, id: &BytesN<32>, o: &Order) {
    let k = Key::Order(id.clone());
    e.storage().persistent().set(&k, o);
    e.storage().persistent().extend_ttl(&k, 30 * DAY_LEDGERS, 90 * DAY_LEDGERS);
}

fn new_order(e: &Env, c: &Config, order_id: &BytesN<32>, buyer: Address, seller_id: BytesN<32>, amount: i128) -> Result<(), Error> {
    if amount <= 0 {
        return Err(Error::BadAmount);
    }
    if e.storage().persistent().has(&Key::Order(order_id.clone())) {
        return Err(Error::OrderExists);
    }
    let now = e.ledger().timestamp();
    let o = Order { buyer, seller_id, amount, created_at: now, deadline: now + c.timeout_secs, status: Status::Open };
    save(e, order_id, &o);
    set_locked(e, locked(e) + amount);
    bump(e);
    OrderOpened { order_id: order_id.clone(), amount }.publish(e);
    Ok(())
}

fn release(e: &Env, c: &Config, order_id: BytesN<32>, mut o: Order) -> Result<(), Error> {
    o.status = Status::Released;
    save(e, &order_id, &o);
    set_locked(e, locked(e) - o.amount);
    token::TokenClient::new(e, &c.usdc).transfer(&e.current_contract_address(), &c.payout, &o.amount);
    let sk = Key::Seller(o.seller_id.clone());
    let mut s: SellerStats = e.storage().persistent().get(&sk).unwrap_or_default();
    s.orders_completed += 1;
    s.volume += o.amount;
    s.last_release = e.ledger().timestamp();
    e.storage().persistent().set(&sk, &s);
    e.storage().persistent().extend_ttl(&sk, 30 * DAY_LEDGERS, 90 * DAY_LEDGERS);
    bump(e);
    OrderReleased { order_id, amount: o.amount, orders_completed: s.orders_completed }.publish(e);
    Ok(())
}

#[contractimpl]
impl Escrow {
    pub fn init(e: Env, admin: Address, usdc: Address, payout: Address, timeout_secs: u64) -> Result<(), Error> {
        if e.storage().instance().has(&Key::Config) {
            return Err(Error::AlreadyInitialized);
        }
        admin.require_auth();
        e.storage().instance().set(&Key::Config, &Config { admin, usdc, payout, timeout_secs });
        set_locked(&e, 0);
        bump(&e);
        Ok(())
    }

    /// x402 path (BUILD.md): payment already landed in the contract; admin locks it to an order.
    pub fn open_order(e: Env, order_id: BytesN<32>, buyer: Address, seller_id: BytesN<32>, amount: i128) -> Result<(), Error> {
        let c = cfg(&e)?;
        c.admin.require_auth();
        let bal = token::TokenClient::new(&e, &c.usdc).balance(&e.current_contract_address());
        if bal < locked(&e) + amount {
            return Err(Error::InsufficientDeposit);
        }
        new_order(&e, &c, &order_id, buyer, seller_id, amount)
    }

    /// Direct path: the buyer's agent pays straight into escrow in one signed call.
    pub fn pay_order(e: Env, order_id: BytesN<32>, buyer: Address, seller_id: BytesN<32>, amount: i128) -> Result<(), Error> {
        let c = cfg(&e)?;
        buyer.require_auth();
        if amount <= 0 {
            return Err(Error::BadAmount);
        }
        token::TokenClient::new(&e, &c.usdc).transfer(&buyer, &e.current_contract_address(), &amount);
        new_order(&e, &c, &order_id, buyer, seller_id, amount)
    }

    /// Buyer (or admin, e.g. on behalf of the buyer in the demo) confirms delivery.
    pub fn confirm_delivery(e: Env, order_id: BytesN<32>, caller: Address) -> Result<(), Error> {
        let c = cfg(&e)?;
        caller.require_auth();
        let o = load(&e, &order_id)?;
        if caller != c.admin && caller != o.buyer {
            panic!("not authorized");
        }
        if o.status != Status::Open {
            return Err(Error::BadStatus);
        }
        release(&e, &c, order_id, o)
    }

    pub fn release_expired(e: Env, order_id: BytesN<32>) -> Result<(), Error> {
        let c = cfg(&e)?;
        let o = load(&e, &order_id)?;
        if o.status != Status::Open {
            return Err(Error::BadStatus);
        }
        if e.ledger().timestamp() < o.deadline {
            return Err(Error::NotExpired);
        }
        release(&e, &c, order_id, o)
    }

    pub fn refund(e: Env, order_id: BytesN<32>) -> Result<(), Error> {
        let c = cfg(&e)?;
        c.admin.require_auth();
        let mut o = load(&e, &order_id)?;
        if o.status != Status::Open {
            return Err(Error::BadStatus);
        }
        o.status = Status::Refunded;
        save(&e, &order_id, &o);
        set_locked(&e, locked(&e) - o.amount);
        token::TokenClient::new(&e, &c.usdc).transfer(&e.current_contract_address(), &o.buyer, &o.amount);
        OrderRefunded { order_id, amount: o.amount }.publish(&e);
        Ok(())
    }

    pub fn get_order(e: Env, order_id: BytesN<32>) -> Result<Order, Error> {
        load(&e, &order_id)
    }

    /// On-chain credit passport: completed orders + volume for a seller.
    pub fn seller_stats(e: Env, seller_id: BytesN<32>) -> SellerStats {
        e.storage().persistent().get(&Key::Seller(seller_id)).unwrap_or_default()
    }

    pub fn total_locked(e: Env) -> i128 {
        locked(&e)
    }
}

mod test;
