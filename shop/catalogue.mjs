// Alice Park shop catalogue: the single source of truth for the shop page and checkout.
// Prices in pence. Costs are Printful's UK prices incl. VAT (Dec 2026), kept here for margin checks.
// pf = Printful catalogue product id. All products are printed by Printful in Wolverhampton, UK.

export const DELIVERY = { fee: 495, freeOver: 7500 }; // £4.95 per order, free on orders of £75+
export const MEMBER_CODE_HINT = "ALICECLUB10";

export const COLOURS = {
  black: { label: "Black", hex: "#1c1c1c", dark: true },
  white: { label: "White", hex: "#f5f4f0", dark: false },
  grey: { label: "Heather grey", hex: "#a3a3a1", dark: true },
  darkgrey: { label: "Dark grey", hex: "#4d4d4d", dark: true },
  green: { label: "Green", hex: "#2d5443", dark: true },
  spruce: { label: "Spruce green", hex: "#24433a", dark: true },
};

// Print designs. light/dark = artwork used on light or dark products.
export const DESIGNS = {
  original: { label: "The Original", light: "/brand/designs/d1-original-light.png", dark: "/brand/designs/d1-original-dark.png", ratio: 300 / 320 },
  seal: { label: "The Soul Seal", light: "/brand/designs/d2-seal-light.png", dark: "/brand/designs/d2-seal-dark.png", ratio: 1 },
  soul: { label: "SOUL", light: "/brand/designs/d3-soul-light.png", dark: "/brand/designs/d3-soul-dark.png", ratio: 320 / 270 },
  // embroidery versions for hats
  cup: { label: "The Cup", light: "/brand/designs/emb-cup-green.png", dark: "/brand/designs/emb-cup-white.png", ratio: 300 / 215 },
  cupline: { label: "Cup & strapline", light: "/brand/designs/emb-cupline-light.png", dark: "/brand/designs/emb-cupline-dark.png", ratio: 300 / 190 },
};

const PRINT = ["original", "seal", "soul"];
const EMB = ["cup", "soul", "cupline"];
const ADULT = ["S", "M", "L", "XL", "2XL"];

export const PRODUCTS = [
  { id: "tee", name: "Organic Tee", blurb: "Stanley/Stella Creator, 100% organic cotton. The everyday one.", price: 3200, cost: 1285, post: 369,
    shape: "tee", designs: PRINT, colours: ["black", "white", "grey"], sizes: ["XS", ...ADULT, "3XL"], pf: 456, tags: ["organic"] },
  { id: "oversized-tee", name: "Oversized Organic Tee", blurb: "Stanley/Stella Blaster. Dropped shoulders, high neck, heavier feel.", price: 3500, cost: 1590, post: 369,
    shape: "tee", wide: true, designs: PRINT, colours: ["black", "white", "grey"], sizes: ADULT, pf: 823, tags: ["organic"] },
  { id: "boxy-tee", name: "Women's Heavyweight Boxy Tee", blurb: "Comfort Colors, garment-dyed heavyweight cotton with a boxy cut.", price: 3500, cost: 1726, post: 369,
    shape: "tee", wide: true, designs: PRINT, colours: ["black", "white"], sizes: ["M", "L", "XL", "2XL"], pf: 862, tags: [] },
  { id: "hoodie", name: "Organic Hoodie", blurb: "Stanley/Stella Cruiser. Soft brushed organic cotton, a proper keeper.", price: 5500, cost: 2994, post: 519,
    shape: "hoodie", designs: PRINT, colours: ["black", "white"], sizes: ADULT, pf: 479, tags: ["organic"] },
  { id: "pocket-hoodie", name: "Side-Pocket Organic Hoodie", blurb: "Stanley/Stella Sounder with side-seam pockets. Clean front for the print.", price: 5500, cost: 2790, post: 519,
    shape: "hoodie", noPouch: true, designs: PRINT, colours: ["black", "white", "grey"], sizes: ADULT, pf: 833, tags: ["organic"] },
  { id: "womens-hoodie", name: "Women's Organic Hoodie", blurb: "Stanley/Stella Nora, a relaxed women's fit. Comes in our green.", price: 5500, cost: 2932, post: 519,
    shape: "hoodie", designs: PRINT, colours: ["green", "black", "white", "grey"], sizes: ADULT, pf: 832, tags: ["organic"] },
  { id: "sweatshirt", name: "Oversized Organic Sweatshirt", blurb: "Stanley/Stella Radder. Roomy, relaxed and very soft.", price: 5000, cost: 3054, post: 519,
    shape: "sweat", designs: PRINT, colours: ["black", "white", "grey"], sizes: ADULT, pf: 822, tags: ["organic"] },
  { id: "gilet", name: "The Sherpa Gilet", blurb: "Stanley/Stella sherpa vest with the cup embroidered on the chest. Warm, cosy, made for winter dog walks. Our statement piece.", price: 8500, cost: 4740, post: 1459,
    shape: "gilet", designs: ["cup", "cupline"], colours: ["black"], sizes: ["XS", ...ADULT, "3XL"], pf: 1707, tags: ["statement", "embroidered"] },
  { id: "dad-hat", name: "Embroidered Dad Hat", blurb: "Yupoong classic, unstructured cotton cap, embroidered on the front.", price: 2800, cost: 1585, post: 339,
    shape: "cap", designs: EMB, colours: ["black", "white", "darkgrey"], sizes: ["One size"], pf: 206, tags: ["embroidered"] },
  { id: "beanie", name: "Cuffed Beanie", blurb: "Yupoong cuffed knit, embroidered on the cuff. Comes in spruce green.", price: 2500, cost: 1444, post: 339,
    shape: "beanie", designs: EMB, colours: ["spruce", "black", "darkgrey", "grey", "white"], sizes: ["One size"], pf: 266, tags: ["embroidered"] },
  { id: "kids-tee", name: "Kids' Organic Tee", blurb: "Stanley/Stella Mini Creator, organic cotton for little ones.", price: 2200, cost: 1463, post: 339,
    shape: "tee", kids: true, designs: PRINT, colours: ["black", "white"], sizes: ["3-4", "5-6", "7-8", "9-11", "12-13"], pf: 476, tags: ["organic", "kids"] },
  { id: "mug", name: "The Orange Mug", blurb: "11oz ceramic, white outside, burnt orange inside, just like ours at the counter.", price: 1800, cost: 856, post: 409,
    shape: "mug", inside: "#c8612b", designs: PRINT, colours: ["white"], sizes: ["11oz"], pf: 403, tags: [] },
  { id: "enamel-mug", name: "Enamel Camping Mug", blurb: "12oz enamel with a dark rim. Park picnics, campsites, shed tea.", price: 2000, cost: 1096, post: 339,
    shape: "enamel", designs: PRINT, colours: ["white"], sizes: ["12oz"], pf: 407, tags: [] },
  { id: "travel-mug", name: "Insulated Travel Mug", blurb: "Stainless steel with a handle. Keeps your flat white hot round the park.", price: 3000, cost: 1897, post: 509,
    shape: "travel", designs: PRINT, colours: ["white"], sizes: ["One size"], pf: 663, tags: [] },
  { id: "canvas", name: "Canvas Wall Print", blurb: "Hand-stretched canvas on a solid wood frame, 3cm deep, ready to hang. SOUL or the Seal, big and bold.", price: 5500,
    prices: { "12″×12″": 5500, "16″×20″": 7500, "24″×36″": 12500 }, cost: 4995, post: 909,
    shape: "canvas", designs: ["soul", "seal"], colours: ["black", "white"], sizes: ["12″×12″", "16″×20″", "24″×36″"], pf: 3, tags: ["premium"] },
  { id: "tote", name: "Organic Tote", blurb: "Stanley/Stella organic cotton shopping bag, embroidered. For the market, the beach, the book swap.", price: 2200, cost: 1230, post: 339,
    shape: "tote", designs: EMB, colours: ["black"], sizes: ["One size"], pf: 1641, tags: ["organic", "embroidered"] },
];

export const priceOf = (p, size) => (p.prices && p.prices[size]) || p.price;
export const findProduct = (id) => PRODUCTS.find((p) => p.id === id);
export const money = (p) => "£" + (p / 100).toFixed(p % 100 ? 2 : 0);
