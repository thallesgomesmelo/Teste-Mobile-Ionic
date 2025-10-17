import { Stripe } from "@capacitor-community/stripe";

Stripe.initialize({
  publishableKey: "pk_test_51RdaS1Qlsea8vAKZC1WmSHcCGXNGGTxJuLZ3iq90MUpeCxq5CUhj5C2QwmHWO008hWIMSaZ0yh75EzrSUpXyvTs6002cYD8L9l",
});


async function pay() {
  // Obter clientSecret do backend
  const response = await fetch("http://localhost:4242/create-payment-intent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount: 1999 }),
  });

  const { clientSecret } = await response.json();

  // Executar pagamento
  await Stripe.createPaymentSheet({
    paymentIntentClientSecret: clientSecret,
    merchantDisplayName: "Seu App",
  });

  const result = await Stripe.presentPaymentSheet();
  if (result.paymentResult === "completed") {
    console.log("✅ Pagamento concluído!");
  } else {
    console.warn("⚠️ Pagamento cancelado ou falhou.");
  }
}