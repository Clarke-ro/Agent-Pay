import { repo } from "./db.js";
import { emit } from "./events.js";

// CHAT_CHANNEL is simulated in this build: messages are stored and pushed to the
// WhatsApp-style seller phone page in /web (Twilio wiring is a later swap-in).
export function whatsapp(sellerId: string, text: string, direction: "in" | "out" = "out") {
  repo.addMessage(sellerId, "whatsapp", direction, text);
  emit("chat.message", { sellerId, direction, text });
}
export function momoSms(sellerId: string, text: string) {
  repo.addMessage(sellerId, "momo", "out", text);
  emit("payout.momo", { sellerId, text });
}
