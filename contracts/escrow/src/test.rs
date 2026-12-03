#![cfg(test)]
use super::*;
use soroban_sdk::{testutils::{Address as _, Ledger}, token::StellarAssetClient, Env};

fn setup() -> (Env, EscrowClient<'static>, Address, Address, Address, token::TokenClient<'static>) {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let payout = Address::generate(&e);
    let buyer = Address::generate(&e);
    let issuer = Address::generate(&e);
    let sac = e.register_stellar_asset_contract_v2(issuer);
    StellarAssetClient::new(&e, &sac.address()).mint(&buyer, &1_000_0000000);
    let id = e.register(Escrow, ());
    let c = EscrowClient::new(&e, &id);
    c.init(&admin, &sac.address(), &payout, &100);
    let t = token::TokenClient::new(&e, &sac.address());
    (e, c, admin, payout, buyer, t)
}

#[test]
fn pay_confirm_releases_to_payout_and_bumps_stats() {
    let (e, c, _admin, payout, buyer, t) = setup();
    let oid = BytesN::from_array(&e, &[1; 32]);
    let sid = BytesN::from_array(&e, &[9; 32]);
    c.pay_order(&oid, &buyer, &sid, &760_000_000);
    assert_eq!(t.balance(&c.address), 760_000_000);
    assert_eq!(c.seller_stats(&sid).orders_completed, 0);
    c.confirm_delivery(&oid, &buyer);
    assert_eq!(t.balance(&payout), 760_000_000);
    assert_eq!(c.total_locked(), 0);
    assert_eq!(c.seller_stats(&sid).orders_completed, 1);
    assert_eq!(c.get_order(&oid).status, Status::Released);
    assert!(c.try_confirm_delivery(&oid, &buyer).is_err());
}

#[test]
fn open_order_needs_deposit_then_refund() {
    let (e, c, admin, _payout, buyer, t) = setup();
    let oid = BytesN::from_array(&e, &[2; 32]);
    let sid = BytesN::from_array(&e, &[9; 32]);
    assert!(c.try_open_order(&oid, &buyer, &sid, &50).is_err());
    t.transfer(&buyer, &c.address, &50);
    c.open_order(&oid, &buyer, &sid, &50);
    let _ = admin;
    c.refund(&oid);
    assert_eq!(t.balance(&buyer), 1_000_0000000);
}

#[test]
fn release_expired_after_deadline() {
    let (e, c, _admin, payout, buyer, t) = setup();
    let oid = BytesN::from_array(&e, &[3; 32]);
    let sid = BytesN::from_array(&e, &[9; 32]);
    c.pay_order(&oid, &buyer, &sid, &10);
    assert!(c.try_release_expired(&oid).is_err());
    e.ledger().with_mut(|l| l.timestamp += 101);
    c.release_expired(&oid);
    assert_eq!(t.balance(&payout), 10);
}
