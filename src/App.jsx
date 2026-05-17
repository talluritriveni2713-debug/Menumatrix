import { useState, useEffect, useCallback } from "react";

/* ═══════════════════════════════════════════════════════════════
   🎨 NEW THEME: Warm Sunrise Palette
   Primary:   Coral → Amber  (#FF6B6B → #FFB347)
   Secondary: Teal  → Mint   (#4ECDC4 → #44CF6C)
   BG:        Warm Cream     (#FFF8F0 → #FFF3E8)
   Cards:     Pure White     (#FFFFFF)
   Text:      Deep Espresso  (#2D1B0E)
   Muted:     Warm Taupe     (#9C7C6E)
   All logic identical to previous version — only styles changed.
═══════════════════════════════════════════════════════════════ */

/* ── Design Tokens ───────────────────────────────────────────── */
const T = {
  /* Backgrounds */
  pageBg:     "#FFF8F0",
  cardBg:     "#FFFFFF",
  cardBg2:    "#FFFAF5",
  inputBg:    "#FFF3E8",
  navBg:      "rgba(255,248,240,0.97)",
  headerBg:   "rgba(255,248,240,0.95)",
  overlayBg:  "rgba(45,27,14,0.75)",

  /* Brand gradients */
  grad:       "linear-gradient(135deg,#FF6B6B,#FFB347)",
  gradGreen:  "linear-gradient(135deg,#4ECDC4,#44CF6C)",
  gradPurple: "linear-gradient(135deg,#A855F7,#EC4899)",
  gradBlue:   "linear-gradient(135deg,#3B82F6,#06B6D4)",
  gradBanner: "linear-gradient(135deg,#FF6B6B 0%,#FF8E53 40%,#FFB347 100%)",

  /* Text */
  text:       "#2D1B0E",
  textSub:    "#6B4F3E",
  textMuted:  "#9C7C6E",
  textLight:  "#BFA99A",

  /* Borders */
  border:     "#F0E0D0",
  borderMd:   "#E8D0BC",

  /* Accents */
  accent:     "#FF6B6B",
  accentAmber:"#FFB347",
  accentTeal: "#4ECDC4",
  accentGreen:"#44CF6C",
  accentRed:  "#FF4757",
  accentStar: "#FFC107",

  /* Shadows */
  shadow:     "0 4px 24px rgba(255,107,107,0.12)",
  shadowMd:   "0 8px 40px rgba(255,107,107,0.18)",
  shadowLg:   "0 20px 60px rgba(255,107,107,0.22)",
  shadowCard: "0 2px 16px rgba(45,27,14,0.08)",
  shadowHover:"0 12px 40px rgba(45,27,14,0.16)",
};

/* ──────────────────────────────────────────────────────────────
   STORAGE
────────────────────────────────────────────────────────────── */
const SK = { USERS:"mmx_users", SESSION:"mmx_session", ORDERS:"mmx_orders", FAVS:"mmx_favs", CART:"mmx_cart" };
const storage = {
  async get(key) {
    try { const r = await window.storage.get(key); if (!r||r.value==null) return null; return JSON.parse(r.value); }
    catch { return null; }
  },
  async set(key,val) { try { await window.storage.set(key,JSON.stringify(val)); } catch {} },
  async del(key)     { try { await window.storage.delete(key); } catch {} },
};

/* ──────────────────────────────────────────────────────────────
   IN-MEMORY STORE
────────────────────────────────────────────────────────────── */
const MEM = { users:[], orders:[], favs:{}, cart:{}, session:null };

async function loadAll() {
  const [users,session,orders,favs,cart] = await Promise.all([
    storage.get(SK.USERS), storage.get(SK.SESSION), storage.get(SK.ORDERS),
    storage.get(SK.FAVS),  storage.get(SK.CART),
  ]);
  MEM.users   = Array.isArray(users)              ? users   : [];
  MEM.session = session                           || null;
  MEM.orders  = Array.isArray(orders)             ? orders  : [];
  MEM.favs    = (favs && typeof favs==="object")  ? favs    : {};
  MEM.cart    = (cart && typeof cart==="object")  ? cart    : {};
  if (MEM.users.length === 0) {
    MEM.users = [
      {id:"u1",name:"Admin User", email:"admin@menumatrix.com",password:"admin123",phone:"9876543210",address:"12 Admin Street, Bangalore",createdAt:"2024-01-01T00:00:00Z"},
      {id:"u2",name:"Food Lover", email:"user@menumatrix.com", password:"user123", phone:"9123456789",address:"45 MG Road, Mumbai",        createdAt:"2024-01-01T00:00:00Z"},
      {id:"u3",name:"Demo Guest", email:"demo@demo.com",       password:"demo",    phone:"",          address:"",                          createdAt:"2024-01-01T00:00:00Z"},
    ];
    await storage.set(SK.USERS, MEM.users);
  }
}

const db = {
  findUserByEmail: em => MEM.users.find(u=>u.email.toLowerCase()===em.toLowerCase().trim())||null,
  findUserById:    id => MEM.users.find(u=>u.id===id)||null,
  createUser:  async u  => { MEM.users=[...MEM.users,u]; await storage.set(SK.USERS,MEM.users); return u; },
  updateUser:  async up => { MEM.users=MEM.users.map(u=>u.id===up.id?up:u); await storage.set(SK.USERS,MEM.users); return up; },
  getSessionUser: ()     => MEM.session ? db.findUserById(MEM.session.userId) : null,
  saveSession: async uid => { MEM.session={userId:uid}; await storage.set(SK.SESSION,MEM.session); },
  clearSession:async ()  => { MEM.session=null; await storage.del(SK.SESSION); },
  getOrdersByUser: uid   => MEM.orders.filter(o=>o.userId===uid),
  addOrder:    async o   => { MEM.orders=[o,...MEM.orders]; await storage.set(SK.ORDERS,MEM.orders); return o; },
  getFavs:         uid   => MEM.favs[uid]||[],
  setFavs:     async (uid,ids) => { MEM.favs={...MEM.favs,[uid]:ids}; await storage.set(SK.FAVS,MEM.favs); return ids; },
  getCart:         uid   => MEM.cart[uid]||[],
  setCart:     async (uid,c)   => { MEM.cart={...MEM.cart,[uid]:c}; await storage.set(SK.CART,MEM.cart); return c; },
};

/* ──────────────────────────────────────────────────────────────
   MENU DATA — 108 items, 16 categories
────────────────────────────────────────────────────────────── */
const V="veg", NV="nonveg";
const CATS=["All","Starters","Biryani & Rice","Main Course","Breads","Chinese","Burgers","Pizza","Pasta","Soups","Salads","Desserts","Beverages","Healthy Bowls","South Indian","Street Food"];
const MENU=[
  {id:1,  name:"Paneer Tikka",              cat:"Starters",       type:V,  price:249,cal:320,rating:4.5,hot:true, img:"🧀",desc:"Marinated cottage cheese grilled in tandoor with smoky spices"},
  {id:2,  name:"Chicken 65",                cat:"Starters",       type:NV, price:289,cal:410,rating:4.7,hot:true, img:"🍗",desc:"Crispy fried chicken with curry leaves & green chilies"},
  {id:3,  name:"Veg Spring Rolls",          cat:"Starters",       type:V,  price:169,cal:240,rating:4.2,hot:false,img:"🥢",desc:"Golden crispy rolls stuffed with seasoned vegetables"},
  {id:4,  name:"Fish Amritsari",            cat:"Starters",       type:NV, price:319,cal:380,rating:4.6,hot:true, img:"🐟",desc:"Batter-fried fish marinated in ajwain and spices"},
  {id:5,  name:"Hara Bhara Kabab",          cat:"Starters",       type:V,  price:199,cal:210,rating:4.3,hot:false,img:"🥗",desc:"Spinach & peas patties flavored with fresh herbs"},
  {id:6,  name:"Mutton Seekh Kebab",        cat:"Starters",       type:NV, price:349,cal:450,rating:4.8,hot:true, img:"🍖",desc:"Minced mutton with spices, flame-grilled on skewers"},
  {id:7,  name:"Aloo Tikki Chaat",          cat:"Starters",       type:V,  price:149,cal:280,rating:4.4,hot:false,img:"🥔",desc:"Crispy potato patties with tangy chutneys & yogurt"},
  {id:8,  name:"Prawn Koliwada",            cat:"Starters",       type:NV, price:399,cal:360,rating:4.5,hot:true, img:"🦐",desc:"Mumbai-style spicy fried prawns with lemon & mint"},
  {id:9,  name:"Dahi Ke Kebab",             cat:"Starters",       type:V,  price:219,cal:290,rating:4.3,hot:false,img:"🫙",desc:"Hung curd patties with aromatic spices, pan-fried golden"},
  {id:10, name:"Chicken Malai Tikka",       cat:"Starters",       type:NV, price:329,cal:390,rating:4.6,hot:false,img:"🍡",desc:"Creamy marinated chicken skewers grilled to perfection"},
  {id:11, name:"Hyderabadi Chicken Biryani",cat:"Biryani & Rice", type:NV, price:399,cal:680,rating:4.9,hot:true, img:"🍚",desc:"Slow-cooked dum chicken biryani with saffron & fried onions"},
  {id:12, name:"Veg Biryani",               cat:"Biryani & Rice", type:V,  price:299,cal:520,rating:4.4,hot:false,img:"🌾",desc:"Fragrant basmati rice with seasonal vegetables & whole spices"},
  {id:13, name:"Mutton Biryani",            cat:"Biryani & Rice", type:NV, price:499,cal:750,rating:4.8,hot:true, img:"🫕",desc:"Tender mutton pieces layered with spiced basmati rice"},
  {id:14, name:"Prawn Biryani",             cat:"Biryani & Rice", type:NV, price:549,cal:640,rating:4.7,hot:true, img:"🍤",desc:"Succulent prawns slow-cooked with fragrant basmati"},
  {id:15, name:"Egg Biryani",               cat:"Biryani & Rice", type:NV, price:279,cal:580,rating:4.3,hot:false,img:"🥚",desc:"Classic dum biryani with boiled eggs & aromatic spices"},
  {id:16, name:"Jeera Rice",                cat:"Biryani & Rice", type:V,  price:149,cal:310,rating:4.1,hot:false,img:"🌿",desc:"Basmati rice tempered with cumin seeds & ghee"},
  {id:17, name:"Mushroom Biryani",          cat:"Biryani & Rice", type:V,  price:319,cal:490,rating:4.4,hot:false,img:"🍄",desc:"Button mushrooms layered with spiced basmati & fried onions"},
  {id:18, name:"Fish Biryani",              cat:"Biryani & Rice", type:NV, price:479,cal:620,rating:4.5,hot:true, img:"🐠",desc:"Coastal-style fish pieces cooked in biryani masala"},
  {id:19, name:"Butter Chicken",            cat:"Main Course",    type:NV, price:349,cal:560,rating:4.8,hot:true, img:"🍛",desc:"Tender chicken in rich, creamy tomato-based makhani sauce"},
  {id:20, name:"Paneer Butter Masala",      cat:"Main Course",    type:V,  price:299,cal:490,rating:4.6,hot:true, img:"🧀",desc:"Cottage cheese cubes in velvety butter-tomato gravy"},
  {id:21, name:"Dal Makhani",               cat:"Main Course",    type:V,  price:249,cal:420,rating:4.7,hot:true, img:"🫘",desc:"Black lentils slow-cooked overnight with cream & butter"},
  {id:22, name:"Rogan Josh",                cat:"Main Course",    type:NV, price:449,cal:610,rating:4.6,hot:false,img:"🍖",desc:"Kashmiri lamb curry with aromatic whole spices"},
  {id:23, name:"Palak Paneer",              cat:"Main Course",    type:V,  price:279,cal:380,rating:4.4,hot:false,img:"🥬",desc:"Cottage cheese in smooth, spiced spinach sauce"},
  {id:24, name:"Chicken Chettinad",         cat:"Main Course",    type:NV, price:379,cal:520,rating:4.7,hot:true, img:"🍗",desc:"Fiery South Indian chicken with freshly ground aromatic spices"},
  {id:25, name:"Kadai Mushroom",            cat:"Main Course",    type:V,  price:269,cal:310,rating:4.3,hot:false,img:"🍄",desc:"Button mushrooms tossed in kadai spices & bell peppers"},
  {id:26, name:"Fish Curry",                cat:"Main Course",    type:NV, price:389,cal:430,rating:4.5,hot:false,img:"🐟",desc:"Coastal fish curry with coconut milk & curry leaves"},
  {id:27, name:"Methi Chicken",             cat:"Main Course",    type:NV, price:359,cal:490,rating:4.4,hot:false,img:"🌿",desc:"Chicken cooked with fresh fenugreek leaves & spices"},
  {id:28, name:"Shahi Paneer",              cat:"Main Course",    type:V,  price:319,cal:510,rating:4.5,hot:false,img:"👑",desc:"Royal paneer in rich cashew-cream sauce with saffron"},
  {id:29, name:"Lamb Keema",                cat:"Main Course",    type:NV, price:419,cal:570,rating:4.6,hot:true, img:"🥩",desc:"Spiced minced lamb with peas, tomatoes & whole spices"},
  {id:30, name:"Chana Masala",              cat:"Main Course",    type:V,  price:229,cal:360,rating:4.5,hot:false,img:"🫘",desc:"Punjabi-style spicy chickpea curry with amchur"},
  {id:31, name:"Butter Naan",               cat:"Breads",         type:V,  price:59, cal:180,rating:4.5,hot:true, img:"🫓",desc:"Soft leavened bread baked in tandoor, brushed with butter"},
  {id:32, name:"Garlic Naan",               cat:"Breads",         type:V,  price:69, cal:195,rating:4.6,hot:true, img:"🧄",desc:"Naan topped with minced garlic & fresh coriander"},
  {id:33, name:"Lachha Paratha",            cat:"Breads",         type:V,  price:79, cal:210,rating:4.4,hot:false,img:"🫓",desc:"Multi-layered whole wheat flatbread on tawa"},
  {id:34, name:"Keema Naan",                cat:"Breads",         type:NV, price:129,cal:310,rating:4.5,hot:false,img:"🫓",desc:"Fluffy naan stuffed with spiced minced meat"},
  {id:35, name:"Cheese Naan",               cat:"Breads",         type:V,  price:99, cal:260,rating:4.4,hot:false,img:"🧀",desc:"Tandoor-baked naan stuffed with melted cheese blend"},
  {id:36, name:"Stuffed Kulcha",            cat:"Breads",         type:V,  price:89, cal:230,rating:4.3,hot:false,img:"🫓",desc:"Amritsari kulcha stuffed with spiced potato & onion"},
  {id:37, name:"Veg Hakka Noodles",         cat:"Chinese",        type:V,  price:199,cal:420,rating:4.2,hot:false,img:"🍜",desc:"Indo-Chinese stir-fried noodles with fresh vegetables"},
  {id:38, name:"Chicken Fried Rice",        cat:"Chinese",        type:NV, price:249,cal:480,rating:4.4,hot:true, img:"🍳",desc:"Wok-tossed rice with chicken, eggs & spring onions"},
  {id:39, name:"Manchurian Gravy",          cat:"Chinese",        type:V,  price:219,cal:350,rating:4.3,hot:true, img:"🥡",desc:"Crispy veggie balls in spicy Manchurian sauce"},
  {id:40, name:"Chilli Chicken",            cat:"Chinese",        type:NV, price:279,cal:410,rating:4.6,hot:true, img:"🌶️",desc:"Juicy chicken tossed with bell peppers in hot sauce"},
  {id:41, name:"Kung Pao Paneer",           cat:"Chinese",        type:V,  price:259,cal:380,rating:4.2,hot:false,img:"🥜",desc:"Spicy stir-fried paneer with peanuts & dried chilies"},
  {id:42, name:"Prawn Chilli Garlic",       cat:"Chinese",        type:NV, price:319,cal:370,rating:4.5,hot:true, img:"🦐",desc:"Stir-fried prawns with garlic, chilli & oyster sauce"},
  {id:43, name:"Schezwan Noodles",          cat:"Chinese",        type:V,  price:219,cal:440,rating:4.3,hot:false,img:"🌶️",desc:"Spicy Schezwan noodles with crunchy vegetables"},
  {id:44, name:"Veg Dim Sum (6 pcs)",       cat:"Chinese",        type:V,  price:249,cal:290,rating:4.4,hot:false,img:"🥟",desc:"Steamed vegetable dumplings with chilli dipping sauce"},
  {id:45, name:"Classic Veg Burger",        cat:"Burgers",        type:V,  price:179,cal:440,rating:4.1,hot:false,img:"🍔",desc:"Aloo tikki patty with lettuce, tomato & herb mayo"},
  {id:46, name:"Crispy Chicken Burger",     cat:"Burgers",        type:NV, price:229,cal:520,rating:4.5,hot:true, img:"🍗",desc:"Buttermilk-fried chicken with coleslaw & pickles"},
  {id:47, name:"Mushroom Swiss Burger",     cat:"Burgers",        type:V,  price:259,cal:480,rating:4.3,hot:false,img:"🍄",desc:"Sautéed mushrooms with Swiss cheese on brioche bun"},
  {id:48, name:"Smoky BBQ Beef Burger",     cat:"Burgers",        type:NV, price:349,cal:680,rating:4.7,hot:true, img:"🥩",desc:"Juicy 100g beef patty, BBQ sauce, caramelised onions"},
  {id:49, name:"Sriracha Chicken Burger",   cat:"Burgers",        type:NV, price:279,cal:550,rating:4.4,hot:false,img:"🌶️",desc:"Grilled chicken with sriracha mayo & jalapeños"},
  {id:50, name:"Double Smash Burger",       cat:"Burgers",        type:NV, price:399,cal:720,rating:4.8,hot:true, img:"🍔",desc:"Two smashed beef patties with American cheese & special sauce"},
  {id:51, name:"Margherita Pizza",          cat:"Pizza",          type:V,  price:299,cal:640,rating:4.4,hot:true, img:"🍕",desc:"Classic tomato base, fresh mozzarella & basil leaves"},
  {id:52, name:"BBQ Chicken Pizza",         cat:"Pizza",          type:NV, price:399,cal:780,rating:4.6,hot:true, img:"🍕",desc:"Smoky BBQ sauce, grilled chicken, red onions & peppers"},
  {id:53, name:"Pesto Veggie Pizza",        cat:"Pizza",          type:V,  price:349,cal:690,rating:4.3,hot:false,img:"🍕",desc:"Basil pesto base with zucchini, bell peppers & olives"},
  {id:54, name:"Pepperoni Pizza",           cat:"Pizza",          type:NV, price:429,cal:820,rating:4.7,hot:true, img:"🍕",desc:"Loaded with pepperoni slices & melted mozzarella"},
  {id:55, name:"Paneer Tikka Pizza",        cat:"Pizza",          type:V,  price:369,cal:710,rating:4.5,hot:false,img:"🍕",desc:"Desi fusion: paneer tikka on tomato base with mint chutney"},
  {id:56, name:"4-Cheese Pizza",            cat:"Pizza",          type:V,  price:449,cal:860,rating:4.6,hot:false,img:"🍕",desc:"Mozzarella, cheddar, gouda & parmesan with truffle oil"},
  {id:57, name:"Penne Arrabbiata",          cat:"Pasta",          type:V,  price:269,cal:510,rating:4.2,hot:false,img:"🍝",desc:"Penne in spicy tomato-garlic sauce with fresh basil"},
  {id:58, name:"Chicken Alfredo",           cat:"Pasta",          type:NV, price:329,cal:680,rating:4.5,hot:true, img:"🍝",desc:"Fettuccine with grilled chicken in creamy Alfredo sauce"},
  {id:59, name:"Mushroom Risotto",          cat:"Pasta",          type:V,  price:319,cal:560,rating:4.4,hot:false,img:"🍚",desc:"Arborio rice with wild mushrooms, white wine & parmesan"},
  {id:60, name:"Prawn Aglio e Olio",        cat:"Pasta",          type:NV, price:379,cal:590,rating:4.5,hot:false,img:"🦐",desc:"Linguine with prawns, garlic, chilli & olive oil"},
  {id:61, name:"Pesto Pasta",               cat:"Pasta",          type:V,  price:289,cal:530,rating:4.3,hot:false,img:"🌿",desc:"Fusilli with fresh basil pesto, cherry tomatoes & pine nuts"},
  {id:62, name:"Tomato Basil Soup",         cat:"Soups",          type:V,  price:149,cal:180,rating:4.3,hot:false,img:"🍅",desc:"Velvety roasted tomato soup with fresh basil cream"},
  {id:63, name:"Sweet Corn Chicken Soup",   cat:"Soups",          type:NV, price:179,cal:220,rating:4.4,hot:true, img:"🌽",desc:"Classic Indo-Chinese sweet corn soup with shredded chicken"},
  {id:64, name:"Hot & Sour Soup",           cat:"Soups",          type:V,  price:159,cal:195,rating:4.2,hot:false,img:"🍲",desc:"Tangy-spicy soup with mushrooms, tofu & vinegar"},
  {id:65, name:"Lemon Coriander Soup",      cat:"Soups",          type:V,  price:149,cal:120,rating:4.1,hot:false,img:"🍋",desc:"Light clear broth with lemon zest & fresh coriander"},
  {id:66, name:"Mulligatawny Soup",         cat:"Soups",          type:NV, price:189,cal:250,rating:4.3,hot:false,img:"🍛",desc:"Anglo-Indian spiced lentil soup with chicken & apple"},
  {id:67, name:"Caesar Salad",              cat:"Salads",         type:V,  price:229,cal:290,rating:4.3,hot:false,img:"🥗",desc:"Romaine lettuce, croutons & parmesan in Caesar dressing"},
  {id:68, name:"Grilled Chicken Salad",     cat:"Salads",         type:NV, price:279,cal:340,rating:4.5,hot:true, img:"🥙",desc:"Grilled chicken breast over mixed greens with vinaigrette"},
  {id:69, name:"Greek Salad",               cat:"Salads",         type:V,  price:199,cal:210,rating:4.1,hot:false,img:"🫒",desc:"Cucumber, tomato, feta & olives with lemon-herb dressing"},
  {id:70, name:"Watermelon Feta Salad",     cat:"Salads",         type:V,  price:219,cal:180,rating:4.3,hot:false,img:"🍉",desc:"Fresh watermelon, feta cheese, mint & balsamic glaze"},
  {id:71, name:"Gulab Jamun",               cat:"Desserts",       type:V,  price:99, cal:320,rating:4.7,hot:true, img:"🟤",desc:"Milk-solid dumplings soaked in rose-cardamom syrup"},
  {id:72, name:"Chocolate Lava Cake",       cat:"Desserts",       type:V,  price:199,cal:480,rating:4.8,hot:true, img:"🍫",desc:"Warm chocolate cake with molten center & vanilla ice cream"},
  {id:73, name:"Mango Kulfi",               cat:"Desserts",       type:V,  price:129,cal:270,rating:4.5,hot:false,img:"🥭",desc:"Traditional Indian ice cream with real Alphonso mango pulp"},
  {id:74, name:"Rasmalai",                  cat:"Desserts",       type:V,  price:149,cal:290,rating:4.6,hot:true, img:"🍮",desc:"Soft cottage cheese patties in saffron-cardamom milk"},
  {id:75, name:"Tiramisu",                  cat:"Desserts",       type:V,  price:229,cal:440,rating:4.6,hot:false,img:"☕",desc:"Classic Italian dessert with mascarpone & espresso ladyfingers"},
  {id:76, name:"Gajar Halwa",               cat:"Desserts",       type:V,  price:119,cal:350,rating:4.5,hot:false,img:"🥕",desc:"Slow-cooked carrot pudding with khoya, cashews & cardamom"},
  {id:77, name:"Cheesecake Slice",          cat:"Desserts",       type:V,  price:199,cal:420,rating:4.4,hot:false,img:"🍰",desc:"New York-style baked cheesecake with berry coulis"},
  {id:78, name:"Rabdi Falooda",             cat:"Desserts",       type:V,  price:169,cal:380,rating:4.5,hot:true, img:"🌸",desc:"Rose falooda with rabdi, basil seeds & vermicelli"},
  {id:79, name:"Mango Lassi",               cat:"Beverages",      type:V,  price:99, cal:210,rating:4.6,hot:true, img:"🥭",desc:"Chilled yogurt drink with Alphonso mango pulp"},
  {id:80, name:"Masala Chaas",              cat:"Beverages",      type:V,  price:69, cal:90, rating:4.3,hot:false,img:"🥛",desc:"Spiced buttermilk with cumin, ginger & fresh mint"},
  {id:81, name:"Cold Coffee",               cat:"Beverages",      type:V,  price:129,cal:180,rating:4.4,hot:true, img:"☕",desc:"Creamy blended coffee with ice cream & chocolate syrup"},
  {id:82, name:"Fresh Lime Soda",           cat:"Beverages",      type:V,  price:79, cal:50, rating:4.2,hot:false,img:"🍋",desc:"Refreshing lime juice with soda, salt & mint"},
  {id:83, name:"Watermelon Juice",          cat:"Beverages",      type:V,  price:89, cal:80, rating:4.4,hot:false,img:"🍉",desc:"Fresh-pressed watermelon juice with a pinch of black salt"},
  {id:84, name:"Masala Chai",               cat:"Beverages",      type:V,  price:59, cal:90, rating:4.5,hot:false,img:"🫖",desc:"Aromatic Indian tea brewed with ginger, cardamom & spices"},
  {id:85, name:"Virgin Mojito",             cat:"Beverages",      type:V,  price:119,cal:70, rating:4.4,hot:false,img:"🍹",desc:"Fresh lime, mint, soda & sugar over crushed ice"},
  {id:86, name:"Rose Sharbat",              cat:"Beverages",      type:V,  price:79, cal:110,rating:4.2,hot:false,img:"🌹",desc:"Chilled rose syrup drink with basil seeds & milk"},
  {id:87, name:"Quinoa Power Bowl",         cat:"Healthy Bowls",  type:V,  price:299,cal:380,rating:4.4,hot:false,img:"🥣",desc:"Quinoa with roasted veggies, chickpeas & tahini drizzle"},
  {id:88, name:"Grilled Salmon Bowl",       cat:"Healthy Bowls",  type:NV, price:449,cal:420,rating:4.7,hot:true, img:"🐟",desc:"Omega-rich grilled salmon over brown rice with greens"},
  {id:89, name:"Acai Berry Bowl",           cat:"Healthy Bowls",  type:V,  price:259,cal:310,rating:4.5,hot:true, img:"🫐",desc:"Blended acai with granola, banana, honey & fresh berries"},
  {id:90, name:"Buddha Bowl",               cat:"Healthy Bowls",  type:V,  price:279,cal:350,rating:4.4,hot:false,img:"🥢",desc:"Brown rice, roasted veggies, avocado & lemon-tahini"},
  {id:91, name:"Chicken Protein Bowl",      cat:"Healthy Bowls",  type:NV, price:349,cal:460,rating:4.5,hot:false,img:"💪",desc:"Grilled chicken, edamame, quinoa, spinach & avocado"},
  {id:92, name:"Masala Dosa",               cat:"South Indian",   type:V,  price:149,cal:380,rating:4.6,hot:true, img:"🫓",desc:"Crispy rice crepe stuffed with spiced potato & chutneys"},
  {id:93, name:"Idli Sambar (4 pcs)",       cat:"South Indian",   type:V,  price:99, cal:240,rating:4.4,hot:false,img:"⚪",desc:"Steamed rice cakes with lentil sambar & coconut chutney"},
  {id:94, name:"Chettinad Fish Fry",        cat:"South Indian",   type:NV, price:349,cal:420,rating:4.7,hot:true, img:"🐟",desc:"Whole fish marinated in Chettinad masala & pan-fried"},
  {id:95, name:"Appam with Stew",           cat:"South Indian",   type:V,  price:179,cal:350,rating:4.4,hot:false,img:"🍳",desc:"Lacy rice hoppers with Kerala-style vegetable stew"},
  {id:96, name:"Chicken Chettinad Curry",   cat:"South Indian",   type:NV, price:329,cal:510,rating:4.7,hot:true, img:"🍛",desc:"Authentic Chettinad chicken with kalpasi & marathi mokku"},
  {id:97, name:"Medu Vada (2 pcs)",         cat:"South Indian",   type:V,  price:89, cal:200,rating:4.3,hot:false,img:"🍩",desc:"Crispy lentil doughnuts served with sambar & chutney"},
  {id:98, name:"Kerala Prawn Curry",        cat:"South Indian",   type:NV, price:379,cal:440,rating:4.6,hot:true, img:"🦐",desc:"Prawns in rich coconut-based Kerala curry with raw mango"},
  {id:99, name:"Pav Bhaji",                 cat:"Street Food",    type:V,  price:149,cal:420,rating:4.6,hot:true, img:"🍞",desc:"Spiced mashed vegetable curry with buttered Mumbai pav"},
  {id:100,name:"Chole Bhature",             cat:"Street Food",    type:V,  price:169,cal:580,rating:4.7,hot:true, img:"🫘",desc:"Spicy Punjabi chickpea curry with fluffy deep-fried bhature"},
  {id:101,name:"Samosa (2 pcs)",            cat:"Street Food",    type:V,  price:79, cal:280,rating:4.4,hot:false,img:"🔺",desc:"Crispy pastry filled with spiced potatoes & peas"},
  {id:102,name:"Vada Pav",                  cat:"Street Food",    type:V,  price:69, cal:310,rating:4.5,hot:false,img:"🍔",desc:"Mumbai's beloved spicy potato vada in a soft pav"},
  {id:103,name:"Bhel Puri",                 cat:"Street Food",    type:V,  price:99, cal:220,rating:4.3,hot:false,img:"🥗",desc:"Puffed rice with sev, onions, tomatoes & tangy chutneys"},
  {id:104,name:"Kathi Roll",                cat:"Street Food",    type:NV, price:179,cal:480,rating:4.5,hot:true, img:"🌯",desc:"Paratha roll stuffed with egg, chicken tikka & veggies"},
  {id:105,name:"Raj Kachori",               cat:"Street Food",    type:V,  price:129,cal:350,rating:4.4,hot:false,img:"🥗",desc:"Giant crispy kachori filled with sprouts, chutneys & yogurt"},
  {id:106,name:"Veg Momos (8 pcs)",         cat:"Street Food",    type:V,  price:139,cal:300,rating:4.6,hot:true, img:"🥟",desc:"Steamed Tibetan dumplings with spicy red chutney"},
  {id:107,name:"Chicken Momos (8 pcs)",     cat:"Street Food",    type:NV, price:169,cal:360,rating:4.7,hot:true, img:"🥟",desc:"Juicy chicken steamed dumplings with fiery schezwan sauce"},
  {id:108,name:"Dahi Puri (6 pcs)",         cat:"Street Food",    type:V,  price:109,cal:240,rating:4.4,hot:false,img:"⚪",desc:"Crispy puris filled with potato, yogurt & sweet-sour chutneys"},
];

/* ──────────────────────────────────────────────────────────────
   TOAST
────────────────────────────────────────────────────────────── */
function useToast() {
  const [list,setList]=useState([]);
  const show=useCallback((msg,type="info")=>{
    const id=Date.now()+Math.random();
    setList(p=>[...p,{id,msg,type}]);
    setTimeout(()=>setList(p=>p.filter(t=>t.id!==id)),2800);
  },[]);
  return{list,show};
}
function Toasts({list}){
  const colors={success:"linear-gradient(135deg,#44CF6C,#4ECDC4)",error:"linear-gradient(135deg,#FF6B6B,#FF4757)",info:"linear-gradient(135deg,#A855F7,#EC4899)",warn:"linear-gradient(135deg,#FFB347,#FF8E53)"};
  return(
    <div style={{position:"fixed",bottom:90,left:"50%",transform:"translateX(-50%)",zIndex:9999,
      display:"flex",flexDirection:"column",gap:8,pointerEvents:"none",alignItems:"center",width:"max-content",maxWidth:"90vw"}}>
      {list.map(t=>(
        <div key={t.id} style={{background:colors[t.type]||colors.info,color:"#fff",padding:"11px 26px",
          borderRadius:30,fontSize:13,fontWeight:700,boxShadow:"0 8px 32px rgba(255,107,107,0.35)",
          animation:"fadeUp .25s ease",letterSpacing:.2}}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   SMALL ATOMS
────────────────────────────────────────────────────────────── */
const VDot=()=>(
  <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",
    width:17,height:17,border:"2px solid #44CF6C",borderRadius:3,flexShrink:0,background:"#F0FFF4"}}>
    <span style={{width:7,height:7,borderRadius:"50%",background:"#44CF6C"}}/>
  </span>
);
const NVDot=()=>(
  <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",
    width:17,height:17,border:"2px solid #FF6B6B",borderRadius:3,flexShrink:0,background:"#FFF5F5"}}>
    <span style={{width:7,height:7,borderRadius:"50%",background:"#FF6B6B"}}/>
  </span>
);
const Stars=({r})=>{
  const f=Math.floor(r),h=r%1>=.5;
  return(
    <span style={{fontSize:11}}>
      <span style={{color:T.accentStar}}>{"★".repeat(f)}{h?"½":""}</span>
      <span style={{color:"#E8D0BC"}}>{"★".repeat(5-f-(h?1:0))}</span>
      <span style={{color:T.textMuted,marginLeft:3,fontWeight:600}}>{r.toFixed(1)}</span>
    </span>
  );
};
const BtnSm=({bg,onClick,children})=>(
  <button onClick={onClick} style={{width:32,height:32,borderRadius:10,background:bg,border:"none",
    color:"#fff",fontSize:18,cursor:"pointer",fontWeight:800,lineHeight:1,fontFamily:"inherit",
    boxShadow:`0 3px 10px ${bg}55`}}>
    {children}
  </button>
);
const Empty=({icon,title,sub})=>(
  <div style={{textAlign:"center",padding:"60px 20px",color:T.textMuted}}>
    <div style={{fontSize:64,filter:"drop-shadow(0 4px 12px rgba(255,107,107,0.2))"}}>{icon}</div>
    <div style={{fontSize:18,fontWeight:700,color:T.text,marginTop:14}}>{title}</div>
    {sub&&<div style={{marginTop:6,fontSize:13,color:T.textMuted}}>{sub}</div>}
  </div>
);

/* ──────────────────────────────────────────────────────────────
   GLOBAL CSS
────────────────────────────────────────────────────────────── */
const GCSS=()=>(
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap');
    *{-webkit-tap-highlight-color:transparent;box-sizing:border-box}
    body{background:${T.pageBg}}
    ::-webkit-scrollbar{width:5px;height:5px}
    ::-webkit-scrollbar-track{background:${T.pageBg}}
    ::-webkit-scrollbar-thumb{background:#F0C8B0;border-radius:4px}
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    @keyframes shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
  `}</style>
);

/* ──────────────────────────────────────────────────────────────
   AUTH SCREEN
────────────────────────────────────────────────────────────── */
function AuthScreen({onLogin}){
  const [mode,setMode]=useState("login");
  const [name,setName]=useState("");
  const [email,setEmail]=useState("");
  const [pass,setPass]=useState("");
  const [err,setErr]=useState("");
  const [busy,setBusy]=useState(false);

  const go=async()=>{
    setErr("");
    if(mode==="login"){
      if(!email.trim()||!pass){setErr("Please fill in all fields");return;}
      setBusy(true);
      const user=db.findUserByEmail(email.trim());
      if(!user||user.password!==pass){setErr("Invalid email or password");setBusy(false);return;}
      await db.saveSession(user.id);
      onLogin(user);
    } else {
      if(!name.trim()){setErr("Name is required");return;}
      if(!email.includes("@")){setErr("Enter a valid email");return;}
      if(pass.length<4){setErr("Password must be at least 4 characters");return;}
      setBusy(true);
      if(db.findUserByEmail(email.trim())){setErr("Email already registered – sign in instead");setBusy(false);return;}
      const nu={id:"u_"+Date.now(),name:name.trim(),email:email.toLowerCase().trim(),password:pass,phone:"",address:"",createdAt:new Date().toISOString()};
      await db.createUser(nu);
      await db.saveSession(nu.id);
      onLogin(nu);
    }
    setBusy(false);
  };

  const fill=(em,pw)=>{setEmail(em);setPass(pw);setMode("login");setErr("");};

  const inp={
    width:"100%",padding:"13px 16px",background:T.inputBg,border:`1.5px solid ${T.border}`,
    borderRadius:14,color:T.text,fontSize:14,outline:"none",boxSizing:"border-box",
    fontFamily:"inherit",transition:"border-color .2s",
  };
  const lbl={fontSize:12,fontWeight:700,color:T.textSub,display:"block",marginBottom:7,letterSpacing:.3};

  return(
    <div style={{minHeight:"100vh",background:`linear-gradient(160deg,#FFF0E6 0%,#FFF8F0 50%,#F0FFF8 100%)`,
      display:"flex",alignItems:"center",justifyContent:"center",padding:20,fontFamily:"'Nunito',sans-serif",
      position:"relative",overflow:"hidden"}}>

      {/* Decorative blobs */}
      <div style={{position:"absolute",top:-80,right:-80,width:300,height:300,borderRadius:"50%",
        background:"radial-gradient(circle,rgba(255,179,71,0.25),transparent 70%)",pointerEvents:"none"}}/>
      <div style={{position:"absolute",bottom:-60,left:-60,width:250,height:250,borderRadius:"50%",
        background:"radial-gradient(circle,rgba(78,205,196,0.2),transparent 70%)",pointerEvents:"none"}}/>

      <div style={{background:"#FFFFFF",borderRadius:28,padding:"40px 36px",width:"100%",maxWidth:430,
        boxShadow:"0 24px 80px rgba(255,107,107,0.18), 0 8px 32px rgba(45,27,14,0.08)",
        border:`1px solid ${T.border}`,position:"relative",zIndex:1}}>

        {/* Logo */}
        <div style={{textAlign:"center",marginBottom:30}}>
          <div style={{width:72,height:72,borderRadius:"50%",background:T.grad,
            display:"flex",alignItems:"center",justifyContent:"center",fontSize:34,
            margin:"0 auto 14px",boxShadow:T.shadowMd}}>🍽️</div>
          <div style={{fontSize:28,fontWeight:900,
            background:T.gradBanner,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
            MenuMatrix
          </div>
          <div style={{color:T.textMuted,fontSize:13,marginTop:5,fontWeight:600}}>
            108 dishes · Delivered with love 💛
          </div>
        </div>

        {/* Mode tabs */}
        <div style={{display:"flex",background:T.inputBg,borderRadius:16,padding:5,marginBottom:26,
          border:`1px solid ${T.border}`}}>
          {[["login","Sign In"],["register","Register"]].map(([m,l])=>(
            <button key={m} onClick={()=>{setMode(m);setErr("");}}
              style={{flex:1,padding:"11px",borderRadius:13,border:"none",cursor:"pointer",
                fontSize:14,fontWeight:800,fontFamily:"inherit",transition:"all .2s",
                background:mode===m?T.grad:"transparent",
                color:mode===m?"#fff":T.textMuted,
                boxShadow:mode===m?"0 4px 16px rgba(255,107,107,0.3)":"none"}}>
              {l}
            </button>
          ))}
        </div>

        {mode==="register"&&<>
          <label style={lbl}>Full Name</label>
          <input style={{...inp,marginBottom:16}} value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name"
            onFocus={e=>e.target.style.borderColor=T.accent} onBlur={e=>e.target.style.borderColor=T.border}/>
        </>}

        <label style={lbl}>Email Address</label>
        <input style={{...inp,marginBottom:16}} type="email" value={email} onChange={e=>setEmail(e.target.value)}
          placeholder="your@email.com" onKeyDown={e=>e.key==="Enter"&&go()}
          onFocus={e=>e.target.style.borderColor=T.accent} onBlur={e=>e.target.style.borderColor=T.border}/>

        <label style={lbl}>Password</label>
        <input style={{...inp,marginBottom:4}} type="password" value={pass} onChange={e=>setPass(e.target.value)}
          placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&go()}
          onFocus={e=>e.target.style.borderColor=T.accent} onBlur={e=>e.target.style.borderColor=T.border}/>

        {err&&<div style={{color:T.accentRed,fontSize:13,fontWeight:700,margin:"10px 0",
          padding:"10px 14px",background:"#FFF5F5",borderRadius:10,border:"1px solid #FFD5D5"}}>
          ⚠️ {err}
        </div>}

        <button onClick={go} disabled={busy}
          style={{width:"100%",padding:"15px",marginTop:18,background:busy?"#F0C8B0":T.grad,
            border:"none",borderRadius:16,color:"#fff",fontSize:15,fontWeight:800,
            cursor:busy?"not-allowed":"pointer",opacity:busy?.7:1,fontFamily:"inherit",
            boxShadow:busy?"none":T.shadowMd,transition:"all .2s",letterSpacing:.3}}>
          {busy?"⏳ Please wait…":mode==="login"?"Sign In →":"Create Account →"}
        </button>

        {/* Demo chips */}
        <div style={{marginTop:22,textAlign:"center"}}>
          <div style={{color:T.textLight,fontSize:12,marginBottom:10,fontWeight:700}}>⚡ Quick demo logins</div>
          <div style={{display:"flex",justifyContent:"center",gap:8,flexWrap:"wrap"}}>
            {[["admin@menumatrix.com","admin123","👑 Admin"],
              ["user@menumatrix.com","user123","🍕 Food Lover"],
              ["demo@demo.com","demo","👤 Guest"]].map(([em,pw,label])=>(
              <span key={em} onClick={()=>fill(em,pw)}
                style={{background:"linear-gradient(135deg,#FFF0E6,#FFE8D6)",border:`1.5px solid ${T.border}`,
                  borderRadius:20,padding:"5px 14px",color:T.accent,fontSize:12,cursor:"pointer",
                  fontWeight:700,transition:"all .15s",boxShadow:"0 2px 8px rgba(255,107,107,0.12)"}}>
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
      <GCSS/>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   ITEM CARD
────────────────────────────────────────────────────────────── */
function ItemCard({item,qty,onAdd,onInc,onDec,isFav,onFavToggle}){
  return(
    <div style={{background:T.cardBg,borderRadius:22,overflow:"hidden",
      border:`1px solid ${T.border}`,display:"flex",flexDirection:"column",
      boxShadow:T.shadowCard,transition:"transform .2s,box-shadow .2s"}}
      onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-4px)";e.currentTarget.style.boxShadow=T.shadowHover;}}
      onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow=T.shadowCard;}}>

      {/* Image area with warm gradient bg */}
      <div style={{background:`linear-gradient(160deg,#FFF8F0,#FFF0E0)`,padding:"26px 0",
        textAlign:"center",fontSize:54,position:"relative",userSelect:"none",
        borderBottom:`1px solid ${T.border}`}}>
        <span style={{filter:"drop-shadow(0 4px 8px rgba(255,107,107,0.2))"}}>{item.img}</span>
        {item.hot&&(
          <span style={{position:"absolute",top:10,left:12,background:T.grad,
            color:"#fff",fontSize:10,fontWeight:800,padding:"4px 10px",borderRadius:20,
            boxShadow:"0 3px 10px rgba(255,107,107,0.4)",letterSpacing:.2}}>🔥 Popular</span>
        )}
        <button onClick={()=>onFavToggle(item.id)}
          style={{position:"absolute",top:10,right:12,background:"rgba(255,255,255,0.9)",
            border:`1px solid ${T.border}`,borderRadius:"50%",width:34,height:34,cursor:"pointer",
            fontSize:16,display:"flex",alignItems:"center",justifyContent:"center",
            boxShadow:"0 2px 8px rgba(45,27,14,0.1)",transition:"transform .15s"}}
          onMouseEnter={e=>e.currentTarget.style.transform="scale(1.2)"}
          onMouseLeave={e=>e.currentTarget.style.transform=""}>
          {isFav?"❤️":"🤍"}
        </button>
      </div>

      {/* Content */}
      <div style={{padding:"16px 18px",flex:1,display:"flex",flexDirection:"column",gap:7}}>
        <div style={{display:"flex",alignItems:"flex-start",gap:8}}>
          {item.type===V?<VDot/>:<NVDot/>}
          <span style={{color:T.text,fontWeight:800,fontSize:14,lineHeight:1.3}}>{item.name}</span>
        </div>
        <div style={{color:T.textMuted,fontSize:12,lineHeight:1.55}}>{item.desc}</div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <Stars r={item.rating}/>
          <span style={{color:T.textLight,fontSize:11,background:T.inputBg,
            padding:"2px 8px",borderRadius:20,border:`1px solid ${T.border}`}}>{item.cal} kcal</span>
        </div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:4}}>
          <span style={{fontWeight:900,fontSize:20,
            background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
            ₹{item.price}
          </span>
          {qty===0
            ?<button onClick={()=>onAdd(item)}
               style={{background:T.grad,border:"none",borderRadius:12,color:"#fff",
                 padding:"8px 22px",fontSize:13,fontWeight:800,cursor:"pointer",fontFamily:"inherit",
                 boxShadow:"0 4px 14px rgba(255,107,107,0.35)",transition:"transform .15s"}}
               onMouseEnter={e=>e.currentTarget.style.transform="scale(1.05)"}
               onMouseLeave={e=>e.currentTarget.style.transform=""}>
               + Add
             </button>
            :<div style={{display:"flex",alignItems:"center",gap:8}}>
               <BtnSm bg="linear-gradient(135deg,#FF6B6B,#FF4757)" onClick={()=>onDec(item.id)}>−</BtnSm>
               <span style={{color:T.text,fontWeight:900,minWidth:22,textAlign:"center",fontSize:16}}>{qty}</span>
               <BtnSm bg="linear-gradient(135deg,#44CF6C,#4ECDC4)" onClick={()=>onInc(item.id)}>+</BtnSm>
             </div>
          }
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   MENU PAGE
────────────────────────────────────────────────────────────── */
function MenuPage({userId,cart,favs,onCartChange,onFavsChange,showToast}){
  const [cat,setCat]=useState("All");
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("all");
  const [sort,setSort]=useState("default");

  const items=MENU.filter(i=>{
    if(cat!=="All"&&i.cat!==cat)return false;
    if(filter==="veg"&&i.type!==V)return false;
    if(filter==="nonveg"&&i.type!==NV)return false;
    if(search&&!i.name.toLowerCase().includes(search.toLowerCase()))return false;
    return true;
  }).sort((a,b)=>({price_asc:a.price-b.price,price_desc:b.price-a.price,rating:b.rating-a.rating,popular:(b.hot?1:0)-(a.hot?1:0)}[sort]||0));

  const qty=id=>cart.find(c=>c.id===id)?.qty||0;
  const setCart=async nc=>{onCartChange(nc);await db.setCart(userId,nc);};
  const addItem=async item=>{await setCart([...cart,{...item,qty:1}]);showToast(item.name+" added! 🛒","success");};
  const inc=id=>setCart(cart.map(c=>c.id===id?{...c,qty:c.qty+1}:c));
  const dec=id=>{const it=cart.find(c=>c.id===id);setCart(it?.qty<=1?cart.filter(c=>c.id!==id):cart.map(c=>c.id===id?{...c,qty:c.qty-1}:c));};
  const toggleFav=async id=>{const nf=favs.includes(id)?favs.filter(x=>x!==id):[...favs,id];onFavsChange(nf);await db.setFavs(userId,nf);showToast(nf.includes(id)?"Saved to favourites ❤️":"Removed from favourites","info");};

  const chip=active=>({
    flexShrink:0,padding:"7px 18px",borderRadius:24,border:`1.5px solid ${active?T.accent:T.border}`,
    background:active?T.grad:T.cardBg,color:active?"#fff":T.textSub,fontSize:13,fontWeight:700,
    cursor:"pointer",fontFamily:"inherit",transition:"all .15s",
    boxShadow:active?"0 4px 16px rgba(255,107,107,0.3)":T.shadowCard,
  });

  return(
    <div style={{padding:"16px 16px 100px",background:T.pageBg}}>

      {/* Banner */}
      <div style={{background:T.gradBanner,borderRadius:24,padding:"24px 26px",marginBottom:20,
        position:"relative",overflow:"hidden",boxShadow:T.shadowMd}}>
        <div style={{position:"absolute",right:-30,top:-30,fontSize:120,opacity:.15,pointerEvents:"none",
          transform:"rotate(-15deg)"}}>🍽️</div>
        <div style={{color:"#fff",fontWeight:900,fontSize:22,textShadow:"0 2px 8px rgba(0,0,0,0.1)"}}>
          Good food, great vibes! 🔥
        </div>
        <div style={{color:"rgba(255,255,255,0.85)",fontSize:13,marginTop:6,fontWeight:600}}>
          {MENU.length} dishes · Free delivery on first order 🚀
        </div>
        <div style={{display:"flex",gap:8,marginTop:14,flexWrap:"wrap"}}>
          {[["🥦","Pure Veg"],["🍗","Non-Veg"],["⭐","Top Rated"],["🔥","Popular"]].map(([ic,l])=>(
            <span key={l} style={{background:"rgba(255,255,255,0.25)",backdropFilter:"blur(4px)",
              borderRadius:20,padding:"4px 12px",fontSize:12,fontWeight:700,color:"#fff",
              border:"1px solid rgba(255,255,255,0.4)"}}>
              {ic} {l}
            </span>
          ))}
        </div>
      </div>

      {/* Search */}
      <div style={{position:"relative",marginBottom:14}}>
        <span style={{position:"absolute",left:16,top:"50%",transform:"translateY(-50%)",
          fontSize:17,pointerEvents:"none"}}>🔍</span>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search dishes, cuisines…"
          style={{width:"100%",padding:"13px 16px 13px 46px",background:T.cardBg,
            border:`1.5px solid ${T.border}`,borderRadius:16,color:T.text,fontSize:14,
            outline:"none",boxSizing:"border-box",fontFamily:"inherit",
            boxShadow:T.shadowCard,transition:"border-color .2s"}}
          onFocus={e=>e.target.style.borderColor=T.accent}
          onBlur={e=>e.target.style.borderColor=T.border}/>
      </div>

      {/* Filter row */}
      <div style={{display:"flex",gap:8,marginBottom:12,overflowX:"auto",paddingBottom:4}}>
        <button style={chip(filter==="all")}    onClick={()=>setFilter("all")}>All</button>
        <button style={chip(filter==="veg")}    onClick={()=>setFilter("veg")}>🥦 Veg</button>
        <button style={chip(filter==="nonveg")} onClick={()=>setFilter("nonveg")}>🍗 Non-Veg</button>
        <select value={sort} onChange={e=>setSort(e.target.value)}
          style={{flexShrink:0,padding:"7px 14px",borderRadius:24,border:`1.5px solid ${T.border}`,
            background:T.cardBg,color:T.textSub,fontSize:13,outline:"none",cursor:"pointer",
            fontFamily:"inherit",fontWeight:700,boxShadow:T.shadowCard}}>
          <option value="default">Sort by</option>
          <option value="popular">🔥 Popular</option>
          <option value="rating">⭐ Top Rated</option>
          <option value="price_asc">₹ Low → High</option>
          <option value="price_desc">₹ High → Low</option>
        </select>
      </div>

      {/* Category chips */}
      <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:8,marginBottom:18}}>
        {CATS.map(c=><button key={c} style={chip(cat===c)} onClick={()=>setCat(c)}>{c}</button>)}
      </div>

      <div style={{color:T.textMuted,fontSize:13,marginBottom:14,fontWeight:600}}>
        Showing {items.length} items
      </div>

      {!items.length&&<Empty icon="🍽️" title="No dishes match" sub="Try clearing your filters"/>}

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:18}}>
        {items.map(item=>(
          <ItemCard key={item.id} item={item} qty={qty(item.id)}
            onAdd={addItem} onInc={inc} onDec={dec}
            isFav={favs.includes(item.id)} onFavToggle={toggleFav}/>
        ))}
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   FAVOURITES PAGE
────────────────────────────────────────────────────────────── */
function FavsPage({userId,favs,cart,onCartChange,onFavsChange,showToast}){
  const items=MENU.filter(i=>favs.includes(i.id));
  const qty=id=>cart.find(c=>c.id===id)?.qty||0;
  const setCart=async nc=>{onCartChange(nc);await db.setCart(userId,nc);};
  const addItem=async item=>{await setCart([...cart,{...item,qty:1}]);showToast(item.name+" added! 🛒","success");};
  const inc=id=>setCart(cart.map(c=>c.id===id?{...c,qty:c.qty+1}:c));
  const dec=id=>{const it=cart.find(c=>c.id===id);setCart(it?.qty<=1?cart.filter(c=>c.id!==id):cart.map(c=>c.id===id?{...c,qty:c.qty-1}:c));};
  const toggleFav=async id=>{const nf=favs.filter(x=>x!==id);onFavsChange(nf);await db.setFavs(userId,nf);showToast("Removed from favourites","info");};

  if(!items.length)return <Empty icon="❤️" title="No favourites yet" sub="Tap 🤍 on any dish to save it here"/>;
  return(
    <div style={{padding:"16px 16px 100px",background:T.pageBg}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
        <div style={{width:42,height:42,borderRadius:14,background:"linear-gradient(135deg,#FF6B6B,#EC4899)",
          display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,boxShadow:"0 4px 14px rgba(255,107,107,0.35)"}}>
          ❤️
        </div>
        <h2 style={{color:T.text,fontWeight:900,fontSize:22,margin:0}}>
          Favourites <span style={{background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>({items.length})</span>
        </h2>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:18}}>
        {items.map(item=>(
          <ItemCard key={item.id} item={item} qty={qty(item.id)}
            onAdd={addItem} onInc={inc} onDec={dec}
            isFav={true} onFavToggle={toggleFav}/>
        ))}
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   CART PAGE
────────────────────────────────────────────────────────────── */
function CartPage({userId,cart,onCartChange,onCheckout,showToast}){
  const sub=cart.reduce((s,i)=>s+i.price*i.qty,0);
  const del=cart.length?49:0, tax=Math.round(sub*.05), kcal=cart.reduce((s,i)=>s+i.cal*i.qty,0);
  const setCart=async nc=>{onCartChange(nc);await db.setCart(userId,nc);};
  const inc=id=>setCart(cart.map(c=>c.id===id?{...c,qty:c.qty+1}:c));
  const dec=id=>{const it=cart.find(c=>c.id===id);setCart(it?.qty<=1?cart.filter(c=>c.id!==id):cart.map(c=>c.id===id?{...c,qty:c.qty-1}:c));};
  const rem=async id=>{await setCart(cart.filter(c=>c.id!==id));showToast("Item removed","info");};

  if(!cart.length)return <Empty icon="🛒" title="Your cart is empty" sub="Add some delicious food!"/>;

  return(
    <div style={{padding:"16px 16px 100px",background:T.pageBg}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
        <div style={{width:42,height:42,borderRadius:14,background:T.grad,
          display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,boxShadow:T.shadow}}>
          🛒
        </div>
        <h2 style={{color:T.text,fontWeight:900,fontSize:22,margin:0}}>
          Your Cart <span style={{background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
            ({cart.reduce((s,i)=>s+i.qty,0)} items)
          </span>
        </h2>
      </div>

      {cart.map(item=>(
        <div key={item.id} style={{background:T.cardBg,borderRadius:18,padding:16,marginBottom:12,
          border:`1px solid ${T.border}`,display:"flex",alignItems:"center",gap:14,boxShadow:T.shadowCard}}>
          <div style={{fontSize:42,flexShrink:0,filter:"drop-shadow(0 2px 6px rgba(255,107,107,0.15))"}}>{item.img}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              {item.type===V?<VDot/>:<NVDot/>}
              <span style={{color:T.text,fontWeight:800,fontSize:14}}>{item.name}</span>
            </div>
            <div style={{marginTop:5,fontSize:14,fontWeight:700}}>
              <span style={{color:T.textMuted}}>₹{item.price} × {item.qty} = </span>
              <span style={{background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",fontWeight:900}}>
                ₹{item.price*item.qty}
              </span>
            </div>
          </div>
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <BtnSm bg="linear-gradient(135deg,#FF6B6B,#FF4757)" onClick={()=>dec(item.id)}>−</BtnSm>
              <span style={{color:T.text,fontWeight:900,minWidth:22,textAlign:"center",fontSize:16}}>{item.qty}</span>
              <BtnSm bg="linear-gradient(135deg,#44CF6C,#4ECDC4)" onClick={()=>inc(item.id)}>+</BtnSm>
            </div>
            <button onClick={()=>rem(item.id)}
              style={{background:"none",border:"none",color:T.accentRed,fontSize:12,
                cursor:"pointer",fontWeight:700,fontFamily:"inherit"}}>Remove</button>
          </div>
        </div>
      ))}

      {/* Bill card */}
      <div style={{background:T.cardBg,borderRadius:22,padding:22,border:`1px solid ${T.border}`,
        marginTop:20,boxShadow:T.shadowCard}}>
        <div style={{color:T.text,fontWeight:900,fontSize:17,marginBottom:16,display:"flex",alignItems:"center",gap:8}}>
          <span style={{background:T.gradGreen,width:32,height:32,borderRadius:10,
            display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:16,
            boxShadow:"0 4px 12px rgba(68,207,108,0.3)"}}>🧾</span>
          Bill Summary
        </div>
        {[["Subtotal",`₹${sub}`],["Delivery charge",`₹${del}`],["Taxes & fees (5%)",`₹${tax}`],["Total calories",`${kcal} kcal`]].map(([l,v])=>(
          <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"9px 0",
            borderBottom:`1px solid ${T.border}`,fontSize:14,color:T.textSub,fontWeight:600}}>
            <span>{l}</span><span>{v}</span>
          </div>
        ))}
        <div style={{display:"flex",justifyContent:"space-between",padding:"14px 0 0",fontSize:19,fontWeight:900}}>
          <span style={{color:T.text}}>Grand Total</span>
          <span style={{background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>₹{sub+del+tax}</span>
        </div>
      </div>

      <button onClick={onCheckout}
        style={{width:"100%",marginTop:20,padding:"16px",background:T.grad,border:"none",
          borderRadius:18,color:"#fff",fontSize:16,fontWeight:900,cursor:"pointer",fontFamily:"inherit",
          boxShadow:T.shadowMd,letterSpacing:.3}}>
        Proceed to Payment →
      </button>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   CHECKOUT PAGE
────────────────────────────────────────────────────────────── */
function CheckoutPage({user,cart,onSuccess,onBack}){
  const sub=cart.reduce((s,i)=>s+i.price*i.qty,0),del=49,tax=Math.round(sub*.05),grand=sub+del+tax;
  const [step,setStep]=useState(1);
  const [addr,setAddr]=useState({line1:user.address||"",city:"",state:"",pin:"",phone:user.phone||""});
  const [aErr,setAErr]=useState({});
  const [pay,setPay]=useState("upi");
  const [upi,setUpi]=useState("");
  const [card,setCard]=useState({num:"",exp:"",cvv:"",name:""});
  const [pErr,setPErr]=useState({});
  const [busy,setBusy]=useState(false);
  const [oid]=useState("MM"+Date.now().toString().slice(-8));
  const [eta]=useState(Math.floor(Math.random()*15)+25);

  const vAddr=()=>{const e={};if(!addr.line1.trim())e.line1="Required";if(!addr.city.trim())e.city="Required";if(!addr.state.trim())e.state="Required";if(!/^\d{6}$/.test(addr.pin))e.pin="Enter 6-digit PIN";if(!/^\d{10}$/.test(addr.phone))e.phone="Enter 10-digit number";setAErr(e);return!Object.keys(e).length;};
  const vPay=()=>{const e={};if(pay==="upi"&&(!upi.trim()||!upi.includes("@")))e.upi="Enter valid UPI ID";if(pay==="card"){if(card.num.replace(/\s/g,"").length<16)e.num="Enter 16-digit number";if(!/^\d{2}\/\d{2}$/.test(card.exp))e.exp="Enter MM/YY";if(card.cvv.length<3)e.cvv="Enter 3 digits";if(!card.name.trim())e.name="Required";}setPErr(e);return!Object.keys(e).length;};
  const place=async()=>{if(!vPay())return;setBusy(true);await new Promise(r=>setTimeout(r,1600));const order={id:oid,userId:user.id,userName:user.name,items:cart.map(i=>({id:i.id,name:i.name,qty:i.qty,price:i.price,type:i.type,img:i.img})),subtotal:sub,delivery:del,taxes:tax,total:grand,payMethod:pay,address:{...addr},status:"confirmed",eta,placedAt:new Date().toISOString()};await db.addOrder(order);setBusy(false);onSuccess(order);};

  const cardSx={background:T.cardBg,borderRadius:22,padding:24,border:`1px solid ${T.border}`,marginBottom:20,boxShadow:T.shadowCard};
  const inp={width:"100%",padding:"12px 14px",background:T.inputBg,border:`1.5px solid ${T.border}`,borderRadius:12,color:T.text,fontSize:14,outline:"none",boxSizing:"border-box",fontFamily:"inherit",marginBottom:4,transition:"border-color .2s"};
  const lbl={fontSize:12,fontWeight:700,color:T.textSub,marginBottom:6,display:"block",letterSpacing:.2};
  const FI=({val,onChange,ph,type="text"})=><input type={type} value={val} onChange={e=>onChange(e.target.value)} placeholder={ph} style={inp} onFocus={e=>e.target.style.borderColor=T.accent} onBlur={e=>e.target.style.borderColor=T.border}/>;
  const FE=({msg})=>msg?<div style={{color:T.accentRed,fontSize:12,marginBottom:8,fontWeight:600}}>⚠ {msg}</div>:null;
  const LB=({t})=><label style={lbl}>{t}</label>;
  const PO=({id,label,icon})=>(
    <button onClick={()=>setPay(id)}
      style={{width:"100%",padding:"14px 18px",border:`2px solid ${pay===id?T.accent:T.border}`,
        borderRadius:16,cursor:"pointer",fontFamily:"inherit",
        background:pay===id?"linear-gradient(135deg,rgba(255,107,107,0.08),rgba(255,179,71,0.08))":T.cardBg,
        color:T.text,fontWeight:700,fontSize:14,display:"flex",alignItems:"center",gap:12,marginBottom:10,
        boxShadow:pay===id?"0 4px 16px rgba(255,107,107,0.2)":T.shadowCard,transition:"all .15s"}}>
      <span style={{fontSize:22}}>{icon}</span>{label}
      {pay===id&&<span style={{marginLeft:"auto",background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",fontSize:18,fontWeight:900}}>✓</span>}
    </button>
  );

  return(
    <div style={{padding:"16px 16px 100px",background:T.pageBg}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:24}}>
        <button onClick={onBack} style={{background:T.cardBg,border:`1.5px solid ${T.border}`,
          borderRadius:12,color:T.textSub,padding:"9px 18px",cursor:"pointer",fontSize:14,
          fontWeight:700,fontFamily:"inherit",boxShadow:T.shadowCard}}>← Back</button>
        <h2 style={{color:T.text,fontWeight:900,margin:0,fontSize:20}}>
          {step===1?"📍 Delivery Address":"💳 Payment"}
        </h2>
      </div>

      {/* Progress bar */}
      <div style={{display:"flex",gap:8,marginBottom:28}}>
        {[1,2].map(s=>(
          <div key={s} style={{flex:1,height:6,borderRadius:6,
            background:step>=s?T.grad:T.border,
            boxShadow:step>=s?"0 2px 8px rgba(255,107,107,0.3)":"none",transition:"all .3s"}}/>
        ))}
      </div>

      {step===1&&(
        <div style={cardSx}>
          <div style={{color:T.text,fontWeight:900,fontSize:17,marginBottom:20}}>Delivery Address</div>
          <LB t="Full Address"/>
          <FI val={addr.line1} onChange={v=>setAddr(p=>({...p,line1:v}))} ph="House/Flat, Street, Locality"/>
          <FE msg={aErr.line1}/>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginTop:8}}>
            <div><LB t="City"/><FI val={addr.city} onChange={v=>setAddr(p=>({...p,city:v}))} ph="City"/><FE msg={aErr.city}/></div>
            <div><LB t="State"/><FI val={addr.state} onChange={v=>setAddr(p=>({...p,state:v}))} ph="State"/><FE msg={aErr.state}/></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginTop:4}}>
            <div><LB t="PIN Code"/><FI val={addr.pin} onChange={v=>setAddr(p=>({...p,pin:v.replace(/\D/g,"").slice(0,6)}))} ph="6-digit PIN" type="tel"/><FE msg={aErr.pin}/></div>
            <div><LB t="Mobile Number"/><FI val={addr.phone} onChange={v=>setAddr(p=>({...p,phone:v.replace(/\D/g,"").slice(0,10)}))} ph="10-digit phone" type="tel"/><FE msg={aErr.phone}/></div>
          </div>
          <button onClick={()=>{if(vAddr())setStep(2);}}
            style={{width:"100%",marginTop:18,padding:15,background:T.grad,border:"none",
              borderRadius:16,color:"#fff",fontSize:15,fontWeight:900,cursor:"pointer",fontFamily:"inherit",
              boxShadow:T.shadowMd,letterSpacing:.3}}>
            Continue to Payment →
          </button>
        </div>
      )}

      {step===2&&(<>
        <div style={cardSx}>
          <div style={{color:T.text,fontWeight:900,fontSize:17,marginBottom:16}}>Payment Method</div>
          <PO id="upi"  label="UPI Payment"         icon="📱"/>
          <PO id="card" label="Credit / Debit Card" icon="💳"/>
          <PO id="cod"  label="Cash on Delivery"    icon="💵"/>
          {pay==="upi"&&<div style={{marginTop:12}}><LB t="UPI ID"/><FI val={upi} onChange={setUpi} ph="yourname@upi"/><FE msg={pErr.upi}/></div>}
          {pay==="card"&&<div style={{marginTop:12}}>
            <LB t="Card Number"/><FI val={card.num.replace(/\D/g,"").slice(0,16).replace(/(.{4})/g,"$1 ").trim()} onChange={v=>setCard(p=>({...p,num:v}))} ph="1234 5678 9012 3456"/><FE msg={pErr.num}/>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              <div><LB t="Expiry"/><FI val={card.exp} onChange={v=>{const d=v.replace(/\D/g,"").slice(0,4);setCard(p=>({...p,exp:d.length>=3?d.slice(0,2)+"/"+d.slice(2):d}))}} ph="MM/YY"/><FE msg={pErr.exp}/></div>
              <div><LB t="CVV"/><FI val={card.cvv} onChange={v=>setCard(p=>({...p,cvv:v.replace(/\D/g,"").slice(0,3)}))} ph="•••" type="password"/><FE msg={pErr.cvv}/></div>
            </div>
            <LB t="Cardholder Name"/><FI val={card.name} onChange={v=>setCard(p=>({...p,name:v}))} ph="Name on card"/><FE msg={pErr.name}/>
          </div>}
        </div>

        {/* Summary */}
        <div style={cardSx}>
          <div style={{color:T.text,fontWeight:900,fontSize:16,marginBottom:14}}>Order Summary</div>
          {cart.map(i=>(
            <div key={i.id} style={{display:"flex",justifyContent:"space-between",
              color:T.textSub,fontSize:13,marginBottom:8,fontWeight:600}}>
              <span>{i.img} {i.name} × {i.qty}</span><span>₹{i.price*i.qty}</span>
            </div>
          ))}
          <div style={{height:1,background:T.border,margin:"12px 0"}}/>
          {[["Delivery","₹"+del],["Taxes","₹"+tax]].map(([l,v])=>(
            <div key={l} style={{display:"flex",justifyContent:"space-between",
              color:T.textMuted,fontSize:13,marginBottom:6,fontWeight:600}}>
              <span>{l}</span><span>{v}</span>
            </div>
          ))}
          <div style={{display:"flex",justifyContent:"space-between",fontSize:20,fontWeight:900,marginTop:10}}>
            <span style={{color:T.text}}>Total</span>
            <span style={{background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>₹{grand}</span>
          </div>
        </div>

        <button onClick={place} disabled={busy}
          style={{width:"100%",padding:16,background:busy?T.border:T.grad,border:"none",
            borderRadius:18,color:"#fff",fontSize:16,fontWeight:900,cursor:busy?"not-allowed":"pointer",
            opacity:busy?.7:1,fontFamily:"inherit",boxShadow:busy?"none":T.shadowMd,letterSpacing:.3}}>
          {busy?"⏳ Placing your order…":`🎉 Place Order · ₹${grand}`}
        </button>
      </>)}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   ORDERS PAGE
────────────────────────────────────────────────────────────── */
function OrdersPage({userId}){
  const orders=db.getOrdersByUser(userId);
  const pm=p=>({upi:"📱 UPI",card:"💳 Card",cod:"💵 COD"}[p]||p||"—");
  const sc=s=>({confirmed:T.accentGreen,pending:T.accentAmber,cancelled:T.accentRed}[s]||T.textMuted);

  if(!orders.length)return <Empty icon="📦" title="No orders yet" sub="Your order history will appear here"/>;

  return(
    <div style={{padding:"16px 16px 100px",background:T.pageBg}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
        <div style={{width:42,height:42,borderRadius:14,background:T.gradGreen,
          display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,
          boxShadow:"0 4px 14px rgba(68,207,108,0.35)"}}>📦</div>
        <h2 style={{color:T.text,fontWeight:900,fontSize:22,margin:0}}>
          My Orders <span style={{background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>({orders.length})</span>
        </h2>
      </div>

      {orders.map(order=>(
        <div key={order.id} style={{background:T.cardBg,borderRadius:22,padding:20,
          marginBottom:16,border:`1px solid ${T.border}`,boxShadow:T.shadowCard}}>
          {/* Header */}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14}}>
            <div>
              <div style={{color:T.text,fontWeight:900,fontSize:15}}>#{order.id}</div>
              <div style={{color:T.textMuted,fontSize:12,marginTop:3,fontWeight:600}}>
                {new Date(order.placedAt).toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}
              </div>
            </div>
            <span style={{background:`${sc(order.status)}18`,color:sc(order.status),
              padding:"5px 14px",borderRadius:20,fontSize:12,fontWeight:800,
              border:`1.5px solid ${sc(order.status)}44`}}>
              ✓ {order.status}
            </span>
          </div>

          {/* Items */}
          <div style={{borderTop:`1px solid ${T.border}`,paddingTop:12,marginBottom:12}}>
            {order.items.map((it,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                <span style={{fontSize:24}}>{it.img||"🍽️"}</span>
                <span style={{color:T.textSub,fontSize:14,flex:1,fontWeight:600}}>{it.name}</span>
                <span style={{color:T.textMuted,fontSize:13,fontWeight:600}}>×{it.qty}</span>
                <span style={{fontWeight:800,fontSize:14,
                  background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
                  ₹{it.price*it.qty}
                </span>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div style={{borderTop:`1px solid ${T.border}`,paddingTop:12,
            display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
            <div style={{color:T.textMuted,fontSize:12,lineHeight:1.8,fontWeight:600}}>
              <div>📍 {order.address?.line1?`${order.address.line1}, `:""}{order.address?.city||"—"}{order.address?.state?", "+order.address.state:""}</div>
              <div>{pm(order.payMethod)} · ⏱ {order.eta}–{order.eta+5} min · 📞 {order.address?.phone||"—"}</div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontWeight:900,fontSize:19,
                background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>₹{order.total}</div>
              <div style={{color:T.textLight,fontSize:11,fontWeight:600}}>{order.items.reduce((s,i)=>s+i.qty,0)} items</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   PROFILE PAGE
────────────────────────────────────────────────────────────── */
function ProfilePage({user,setUser,onLogout,showToast}){
  const [editing,setEditing]=useState(false);
  const [form,setForm]=useState({name:user.name,phone:user.phone||"",address:user.address||""});
  const [saving,setSaving]=useState(false);
  useEffect(()=>{setForm({name:user.name,phone:user.phone||"",address:user.address||""});},[user.id]);

  const save=async()=>{
    if(!form.name.trim()){showToast("Name cannot be empty","error");return;}
    setSaving(true);
    const updated={...user,name:form.name.trim(),phone:form.phone.trim(),address:form.address.trim()};
    await db.updateUser(updated);
    setUser(updated);
    setEditing(false);setSaving(false);
    showToast("Profile saved ✅","success");
  };

  const orders=db.getOrdersByUser(user.id);
  const totalSpent=orders.reduce((s,o)=>s+o.total,0);
  const totalItems=orders.reduce((s,o)=>s+o.items.reduce((ss,i)=>ss+i.qty,0),0);

  const inp={width:"100%",padding:"12px 14px",background:T.inputBg,border:`1.5px solid ${T.border}`,
    borderRadius:12,color:T.text,fontSize:14,outline:"none",boxSizing:"border-box",fontFamily:"inherit",transition:"border-color .2s"};
  const FI=({label,val,onChange,ph,type="text"})=>(
    <div style={{marginBottom:16}}>
      <label style={{fontSize:12,fontWeight:700,color:T.textSub,display:"block",marginBottom:6,letterSpacing:.2}}>{label}</label>
      <input type={type} value={val} onChange={e=>onChange(e.target.value)} placeholder={ph} style={inp}
        onFocus={e=>e.target.style.borderColor=T.accent} onBlur={e=>e.target.style.borderColor=T.border}/>
    </div>
  );

  return(
    <div style={{padding:"16px 16px 100px",background:T.pageBg}}>
      {/* Hero avatar card */}
      <div style={{background:T.gradBanner,borderRadius:24,padding:"30px 24px",marginBottom:20,
        textAlign:"center",position:"relative",overflow:"hidden",boxShadow:T.shadowMd}}>
        <div style={{position:"absolute",right:-40,top:-40,width:200,height:200,borderRadius:"50%",
          background:"rgba(255,255,255,0.1)",pointerEvents:"none"}}/>
        <div style={{width:80,height:80,borderRadius:"50%",background:"rgba(255,255,255,0.25)",
          backdropFilter:"blur(8px)",border:"3px solid rgba(255,255,255,0.6)",
          display:"flex",alignItems:"center",justifyContent:"center",
          fontSize:32,fontWeight:900,color:"#fff",margin:"0 auto 14px",
          boxShadow:"0 8px 32px rgba(0,0,0,0.15)"}}>
          {user.name[0].toUpperCase()}
        </div>
        <div style={{color:"#fff",fontWeight:900,fontSize:22,textShadow:"0 2px 8px rgba(0,0,0,0.1)"}}>{user.name}</div>
        <div style={{color:"rgba(255,255,255,0.8)",fontSize:13,marginTop:4,fontWeight:600}}>{user.email}</div>
      </div>

      {/* Stats */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:20}}>
        {[["📦",orders.length,"Orders",T.grad],["💰","₹"+totalSpent,"Spent",T.gradGreen],["🍽️",totalItems,"Dishes",T.gradPurple]].map(([ic,v,l,g])=>(
          <div key={l} style={{background:T.cardBg,border:`1px solid ${T.border}`,borderRadius:18,
            padding:"16px 8px",textAlign:"center",boxShadow:T.shadowCard}}>
            <div style={{fontSize:24,filter:"drop-shadow(0 2px 6px rgba(255,107,107,0.2))"}}>{ic}</div>
            <div style={{fontWeight:900,fontSize:18,margin:"6px 0 3px",
              background:g,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>{v}</div>
            <div style={{color:T.textMuted,fontSize:12,fontWeight:600}}>{l}</div>
          </div>
        ))}
      </div>

      {/* Profile details */}
      <div style={{background:T.cardBg,borderRadius:22,padding:24,border:`1px solid ${T.border}`,
        marginBottom:16,boxShadow:T.shadowCard}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div style={{color:T.text,fontWeight:900,fontSize:17}}>👤 Profile Details</div>
          {editing
            ?<div style={{display:"flex",gap:8}}>
               <button onClick={()=>{setEditing(false);setForm({name:user.name,phone:user.phone||"",address:user.address||""});}}
                 style={{background:T.inputBg,border:`1.5px solid ${T.border}`,borderRadius:10,
                   color:T.textSub,padding:"8px 16px",cursor:"pointer",fontSize:13,fontWeight:700,fontFamily:"inherit"}}>Cancel</button>
               <button onClick={save} disabled={saving}
                 style={{background:T.grad,border:"none",borderRadius:10,color:"#fff",
                   padding:"8px 20px",cursor:"pointer",fontSize:13,fontWeight:800,
                   opacity:saving?.7:1,fontFamily:"inherit",boxShadow:"0 4px 12px rgba(255,107,107,0.3)"}}>
                 {saving?"Saving…":"Save ✓"}
               </button>
             </div>
            :<button onClick={()=>setEditing(true)}
               style={{background:T.grad,border:"none",borderRadius:10,color:"#fff",
                 padding:"8px 20px",cursor:"pointer",fontSize:13,fontWeight:800,
                 fontFamily:"inherit",boxShadow:"0 4px 12px rgba(255,107,107,0.3)"}}>✏️ Edit</button>
          }
        </div>

        {editing?<>
          <FI label="Full Name"        val={form.name}    onChange={v=>setForm(p=>({...p,name:v}))}    ph="Your full name"/>
          <FI label="Phone Number"     val={form.phone}   onChange={v=>setForm(p=>({...p,phone:v}))}   ph="10-digit mobile number" type="tel"/>
          <FI label="Delivery Address" val={form.address} onChange={v=>setForm(p=>({...p,address:v}))} ph="Your full delivery address"/>
        </>:
          [["👤 Name",user.name],["📧 Email",user.email],
           ["📱 Phone",user.phone||"Not added — click Edit"],
           ["📍 Address",user.address||"Not added — click Edit"],
           ["📅 Member since",new Date(user.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})]
          ].map(([l,v])=>(
            <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"12px 0",
              borderBottom:`1px solid ${T.border}`}}>
              <span style={{color:T.textMuted,fontSize:14,fontWeight:600,flexShrink:0}}>{l}</span>
              <span style={{color:T.text,fontSize:14,fontWeight:700,maxWidth:"60%",textAlign:"right",wordBreak:"break-word"}}>{v}</span>
            </div>
          ))
        }
      </div>

      {/* Recent orders */}
      {orders.length>0&&(
        <div style={{background:T.cardBg,borderRadius:22,padding:24,border:`1px solid ${T.border}`,
          marginBottom:16,boxShadow:T.shadowCard}}>
          <div style={{color:T.text,fontWeight:900,fontSize:17,marginBottom:14}}>🕑 Recent Orders</div>
          {orders.slice(0,3).map(o=>(
            <div key={o.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
              padding:"11px 0",borderBottom:`1px solid ${T.border}`}}>
              <div>
                <div style={{color:T.text,fontSize:13,fontWeight:700}}>#{o.id}</div>
                <div style={{color:T.textMuted,fontSize:12,fontWeight:600}}>{o.items.length} item{o.items.length!==1?"s":""} · {new Date(o.placedAt).toLocaleDateString("en-IN")}</div>
              </div>
              <div style={{fontWeight:900,fontSize:16,
                background:T.grad,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>₹{o.total}</div>
            </div>
          ))}
        </div>
      )}

      <button onClick={onLogout}
        style={{width:"100%",padding:16,background:T.cardBg,border:`2px solid ${T.accentRed}`,
          borderRadius:16,color:T.accentRed,fontSize:15,fontWeight:800,cursor:"pointer",
          fontFamily:"inherit",boxShadow:"0 4px 16px rgba(255,71,87,0.15)",transition:"all .2s"}}>
        Sign Out 👋
      </button>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   ORDER SUCCESS OVERLAY
────────────────────────────────────────────────────────────── */
function OrderSuccess({order,onClose}){
  return(
    <div style={{position:"fixed",inset:0,background:T.overlayBg,zIndex:9990,
      display:"flex",alignItems:"center",justifyContent:"center",padding:20,
      backdropFilter:"blur(6px)"}}>
      <div style={{background:T.cardBg,borderRadius:28,padding:"40px 32px",maxWidth:380,width:"100%",
        border:`1px solid ${T.border}`,textAlign:"center",
        boxShadow:"0 32px 80px rgba(255,107,107,0.25), 0 8px 32px rgba(45,27,14,0.15)",
        animation:"fadeUp .4s ease"}}>
        <div style={{fontSize:76,marginBottom:14,filter:"drop-shadow(0 4px 16px rgba(255,107,107,0.3))"}}>🎉</div>
        <h2 style={{fontWeight:900,margin:"0 0 8px",fontSize:26,
          background:T.gradGreen,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
          Order Placed!
        </h2>
        <div style={{color:T.textMuted,marginBottom:18,fontWeight:600}}>
          Order ID: <strong style={{color:T.text}}>#{order.id}</strong>
        </div>
        <div style={{background:"linear-gradient(135deg,rgba(68,207,108,0.12),rgba(78,205,196,0.12))",
          border:"1.5px solid rgba(68,207,108,0.4)",borderRadius:18,padding:"14px 24px",marginBottom:16,
          fontWeight:900,fontSize:22,
          background2:"",color:"#2D8A4E"}}>
          ⏱️ <span style={{background:T.gradGreen,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
            {order.eta}–{order.eta+5} min ETA
          </span>
        </div>
        <div style={{background:T.inputBg,borderRadius:16,padding:"14px 18px",marginBottom:22,
          textAlign:"left",border:`1px solid ${T.border}`}}>
          {[["📍",`${order.address?.line1||""}, ${order.address?.city||"—"}`],
            ["📞",order.address?.phone||"—"],
            ["💳",(order.payMethod||"—").toUpperCase()+" · ₹"+order.total],
            ["🍽️",order.items.reduce((s,i)=>s+i.qty,0)+" items ordered"]
          ].map(([ic,v])=>(
            <div key={ic} style={{display:"flex",gap:8,marginBottom:7,fontSize:13,color:T.textSub,fontWeight:600}}>
              <span>{ic}</span><span>{v}</span>
            </div>
          ))}
        </div>
        <button onClick={onClose}
          style={{width:"100%",padding:15,background:T.grad,border:"none",borderRadius:16,
            color:"#fff",fontSize:15,fontWeight:900,cursor:"pointer",fontFamily:"inherit",
            boxShadow:T.shadowMd,letterSpacing:.3}}>
          View My Orders →
        </button>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   ROOT APP
────────────────────────────────────────────────────────────── */
export default function App(){
  const [ready,setReady]=useState(false);
  const [user,setUser]=useState(null);
  const [tab,setTab]=useState("menu");
  const [cart,setCart]=useState([]);
  const [favs,setFavs]=useState([]);
  const [checkout,setCheckout]=useState(false);
  const [lastOrder,setLastOrder]=useState(null);
  const {list:toasts,show}=useToast();

  useEffect(()=>{
    (async()=>{
      await loadAll();
      const u=db.getSessionUser();
      if(u){setUser(u);setCart(db.getCart(u.id));setFavs(db.getFavs(u.id));}
      setReady(true);
    })();
  },[]);

  const handleLogin=u=>{setUser(u);setCart(db.getCart(u.id));setFavs(db.getFavs(u.id));setTab("menu");};
  const handleLogout=async()=>{await db.clearSession();setUser(null);setCart([]);setFavs([]);setCheckout(false);setLastOrder(null);setTab("menu");};
  const handleOrderSuccess=async order=>{setCart([]);await db.setCart(user.id,[]);setCheckout(false);setLastOrder(order);setTab("orders");};
  const goTab=t=>{setCheckout(false);setTab(t);};

  if(!ready)return(
    <div style={{minHeight:"100vh",background:`linear-gradient(160deg,#FFF0E6,#FFF8F0,#F0FFF8)`,
      display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Nunito',sans-serif"}}>
      <div style={{textAlign:"center"}}>
        <div style={{width:80,height:80,borderRadius:"50%",background:T.grad,display:"flex",alignItems:"center",
          justifyContent:"center",fontSize:38,margin:"0 auto 16px",boxShadow:T.shadowMd,animation:"pulse 1.2s infinite"}}>🍽️</div>
        <div style={{fontSize:28,fontWeight:900,background:T.gradBanner,
          WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>MenuMatrix</div>
        <div style={{color:T.textMuted,marginTop:8,fontSize:14,fontWeight:600}}>Loading your experience…</div>
      </div>
      <GCSS/>
    </div>
  );

  if(!user)return <AuthScreen onLogin={handleLogin}/>;

  const cartCount=cart.reduce((s,i)=>s+i.qty,0);
  const favCount=favs.length;
  const NAV=[
    {id:"menu",   label:"Menu",   icon:"🍽️"},
    {id:"favs",   label:"Saved",  icon:"❤️", badge:favCount},
    {id:"cart",   label:"Cart",   icon:"🛒", badge:cartCount},
    {id:"orders", label:"Orders", icon:"📦"},
    {id:"profile",label:"Me",     icon:"👤"},
  ];

  const renderPage=()=>{
    if(checkout)return <CheckoutPage user={user} cart={cart} onSuccess={handleOrderSuccess} onBack={()=>setCheckout(false)}/>;
    switch(tab){
      case "menu":    return <MenuPage    userId={user.id} cart={cart} favs={favs} onCartChange={setCart} onFavsChange={setFavs} showToast={show}/>;
      case "favs":    return <FavsPage    userId={user.id} favs={favs} cart={cart} onCartChange={setCart} onFavsChange={setFavs} showToast={show}/>;
      case "cart":    return <CartPage    userId={user.id} cart={cart} onCartChange={setCart} onCheckout={()=>setCheckout(true)} showToast={show}/>;
      case "orders":  return <OrdersPage  userId={user.id}/>;
      case "profile": return <ProfilePage user={user} setUser={setUser} onLogout={handleLogout} showToast={show}/>;
      default: return null;
    }
  };

  return(
    <div style={{background:T.pageBg,minHeight:"100vh",fontFamily:"'Nunito',sans-serif",color:T.text}}>
      <GCSS/>
      <Toasts list={toasts}/>
      {lastOrder&&<OrderSuccess order={lastOrder} onClose={()=>setLastOrder(null)}/>}

      {/* Header */}
      <div style={{position:"sticky",top:0,zIndex:100,background:T.headerBg,
        backdropFilter:"blur(16px)",borderBottom:`1px solid ${T.border}`,
        padding:"13px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",
        boxShadow:"0 2px 20px rgba(255,107,107,0.08)"}}>
        <div style={{fontWeight:900,fontSize:21,background:T.gradBanner,
          WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",
          filter:"drop-shadow(0 2px 4px rgba(255,107,107,0.2))"}}>
          🍽️ MenuMatrix
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          {cartCount>0&&!checkout&&(
            <button onClick={()=>goTab("cart")}
              style={{background:T.grad,border:"none",borderRadius:24,color:"#fff",
                padding:"7px 18px",fontSize:13,fontWeight:800,cursor:"pointer",fontFamily:"inherit",
                boxShadow:"0 4px 14px rgba(255,107,107,0.35)"}}>
              🛒 {cartCount}
            </button>
          )}
          <div onClick={()=>goTab("profile")}
            style={{width:38,height:38,borderRadius:"50%",cursor:"pointer",background:T.grad,
              display:"flex",alignItems:"center",justifyContent:"center",
              fontWeight:900,fontSize:15,color:"#fff",boxShadow:T.shadow}}>
            {user.name[0].toUpperCase()}
          </div>
        </div>
      </div>

      {/* Page content */}
      <div>{renderPage()}</div>

      {/* Bottom nav */}
      {!checkout&&(
        <div style={{position:"fixed",bottom:0,left:0,right:0,background:T.navBg,
          backdropFilter:"blur(16px)",borderTop:`1px solid ${T.border}`,display:"flex",zIndex:100,
          boxShadow:"0 -4px 20px rgba(255,107,107,0.08)"}}>
          {NAV.map(n=>{
            const active=tab===n.id;
            return(
              <button key={n.id} onClick={()=>goTab(n.id)}
                style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",
                  padding:"10px 4px 14px",background:"none",border:"none",cursor:"pointer",
                  position:"relative",fontFamily:"inherit",transition:"all .15s",
                  color:active?T.accent:T.textLight,
                  borderTop:`3px solid ${active?T.accent:"transparent"}`}}>
                <span style={{fontSize:22,filter:active?"drop-shadow(0 2px 6px rgba(255,107,107,0.4))":"none",
                  transition:"filter .15s"}}>{n.icon}</span>
                <span style={{fontSize:10,fontWeight:800,marginTop:3,letterSpacing:.3}}>{n.label}</span>
                {(n.badge||0)>0&&(
                  <span style={{position:"absolute",top:6,right:"calc(50% - 20px)",
                    background:T.grad,color:"#fff",borderRadius:"50%",
                    width:17,height:17,fontSize:10,fontWeight:900,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    border:`2px solid ${T.pageBg}`,boxShadow:"0 2px 8px rgba(255,107,107,0.4)"}}>
                    {n.badge>9?"9+":n.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}