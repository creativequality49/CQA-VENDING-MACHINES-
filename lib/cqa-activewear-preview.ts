// Indicative catalogue for enquiries. Checkout prices come from verified merchant records.
export const previewProducts = [
  { id: "tee", name: "Essential T-shirt", priceCents: 3995, category: "Essentials", shape: "tee" },
  { id: "hoodie", name: "Signature Hoodie", priceCents: 7995, category: "Signature", shape: "hoodie" },
  { id: "zip", name: "Zip-up Hoodie", priceCents: 8995, category: "Signature", shape: "hoodie" },
  { id: "bra", name: "Sports Bra", priceCents: 4495, category: "Performance", shape: "bra" },
  { id: "leggings", name: "Performance Leggings", priceCents: 6995, category: "Performance", shape: "pants" },
  { id: "shorts", name: "Athletic Shorts", priceCents: 4495, category: "Performance", shape: "shorts" },
  { id: "joggers", name: "Joggers", priceCents: 6995, category: "Essentials", shape: "pants" },
  { id: "bag", name: "Gym Bag", priceCents: 5995, category: "Accessories", shape: "bag" },
] as const;
export type PreviewProduct = typeof previewProducts[number];
export const previewSizes = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
export const previewColours = [
  { name: "Black", fill: "#20252d" },
  { name: "White", fill: "#f5f5f5" },
  { name: "Grey", fill: "#858b94" },
  { name: "Blue", fill: "#2469ad" },
];
const aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
export const formatPreviewPrice = (cents: number) => aud.format(cents / 100);

export function previewQuantity(raw: string | null) {
  return raw && /^(?:[1-9]|1\d|20)$/.test(raw) ? Number(raw) : null;
}

export function previewEnquiryUrl(product: PreviewProduct, colour: string, size: string, quantity: number) {
  const params = new URLSearchParams({ service: "activewear", item: product.id, colour, quantity: String(quantity) });
  if (product.category !== "Accessories") params.set("size", size);
  return "/contact?" + params.toString();
}

export function previewEnquiryMessage(params: Pick<URLSearchParams, "get">) {
  if (params.get("service") !== "activewear") return "";
  const product = previewProducts.find(item => item.id === params.get("item"));
  const colour = previewColours.find(item => item.name === params.get("colour"));
  const quantity = previewQuantity(params.get("quantity"));
  const size = params.get("size") || "";
  if (!product || !quantity || !colour || (product.category !== "Accessories" && !previewSizes.includes(size))) return "";

  return [
    "I'm interested in the " + product.name + ".",
    ...(product.category === "Accessories" ? [] : ["Preferred size: " + size]),
    "Preferred colour: " + colour.name,
    "Quantity: " + quantity,
    "Indicative subtotal: " + formatPreviewPrice(product.priceCents * quantity) + " AUD, excluding shipping.",
  ].join("\n");
}
