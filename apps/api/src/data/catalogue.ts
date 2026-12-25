
export type CatalogueProduct = {
  categorySlug: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string;
  referencePriceNote: string;
};

export const catalogue: CatalogueProduct[] = [
  // PHONES & TABLETS

  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-SAM-A07-128",
    name: "Samsung Galaxy A07 4GB RAM 128GB",
    slug: "samsung-galaxy-a07-4gb-128gb",
    description: "Samsung Galaxy A07 smartphone with 4GB RAM and 128GB internal storage.",
    price: 198500,
    imageUrl: "/images/products/samsung-galaxy-a07.webp",
    referencePriceNote: "Provisional Nigerian retail reference: ₦187,000–₦210,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-SAM-A17-128",
    name: "Samsung Galaxy A17 4GB RAM 128GB",
    slug: "samsung-galaxy-a17-4gb-128gb",
    description: "Samsung Galaxy A17 smartphone with 4GB RAM and 128GB internal storage.",
    price: 300000,
    imageUrl: "/images/products/samsung-galaxy-a17.webp",
    referencePriceNote: "Provisional Nigerian retail reference: ₦250,000–₦350,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-SAM-A26-128",
    name: "Samsung Galaxy A26 5G 6GB RAM 128GB",
    slug: "samsung-galaxy-a26-5g-6gb-128gb",
    description: "Samsung Galaxy A26 5G smartphone with 6GB RAM and 128GB internal storage.",
    price: 330000,
    imageUrl: "/images/products/samsung-galaxy-a26-5g.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦330,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-SAM-A36-128",
    name: "Samsung Galaxy A36 5G 8GB RAM 128GB",
    slug: "samsung-galaxy-a36-5g-8gb-128gb",
    description: "Samsung Galaxy A36 5G smartphone with 8GB RAM and 128GB internal storage.",
    price: 410000,
    imageUrl: "/images/products/samsung-galaxy-a36-5g.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦410,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-SAM-A56-128",
    name: "Samsung Galaxy A56 5G 8GB RAM 128GB",
    slug: "samsung-galaxy-a56-5g-8gb-128gb",
    description: "Samsung Galaxy A56 5G smartphone with 8GB RAM and 128GB internal storage.",
    price: 480000,
    imageUrl: "/images/products/samsung-galaxy-a56-5g.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦480,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-RED-15C-128",
    name: "Xiaomi Redmi 15C 6GB RAM 128GB",
    slug: "xiaomi-redmi-15c-6gb-128gb",
    description: "Xiaomi Redmi 15C smartphone with 6GB RAM and 128GB internal storage.",
    price: 185000,
    imageUrl: "/images/products/xiaomi-redmi-15c.webp",
    referencePriceNote: "Provisional Nigerian retail reference: ₦180,000–₦185,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-RED-N15-256",
    name: "Xiaomi Redmi Note 15 8GB RAM 256GB",
    slug: "xiaomi-redmi-note-15-8gb-256gb",
    description: "Xiaomi Redmi Note 15 smartphone with 8GB RAM and 256GB internal storage.",
    price: 460000,
    imageUrl: "/images/products/xiaomi-redmi-note-15.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦460,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-RED-N15P-256",
    name: "Xiaomi Redmi Note 15 Pro 8GB RAM 256GB",
    slug: "xiaomi-redmi-note-15-pro-8gb-256gb",
    description: "Xiaomi Redmi Note 15 Pro smartphone with 8GB RAM and 256GB internal storage.",
    price: 487000,
    imageUrl: "/images/products/xiaomi-redmi-note-15-pro.webp",
    referencePriceNote: "Provisional Nigerian retail reference: ₦474,000–₦500,000.",
  },

  // ELECTRONICS — LAPTOPS

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-HP-240G9-I5",
    name: "HP 240 G9 Core i5 8GB RAM 256GB SSD",
    slug: "hp-240-g9-core-i5-8gb-256gb",
    description: "HP 240 G9 laptop with Intel Core i5 processor, 8GB RAM and 256GB SSD.",
    price: 800000,
    imageUrl: "/images/products/hp-240-g9.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦800,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-HP-250G10-I7",
    name: "HP 250 G10 Core i7 8GB RAM 512GB SSD",
    slug: "hp-250-g10-core-i7-8gb-512gb",
    description: "HP 250 G10 laptop with Intel Core i7 processor, 8GB RAM and 512GB SSD.",
    price: 1000000,
    imageUrl: "/images/products/hp-250-g10.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦1,000,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-DELL-LAT5340-I5",
    name: "Dell Latitude 5340 Core i5 16GB RAM 256GB SSD",
    slug: "dell-latitude-5340-core-i5-16gb-256gb",
    description: "Dell Latitude 5340 laptop with Intel Core i5 processor, 16GB RAM and 256GB SSD.",
    price: 1100000,
    imageUrl: "/images/products/dell-latitude-5340.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦1,100,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LEN-E14G7-U7",
    name: "Lenovo ThinkPad E14 Gen 7 Core Ultra 7 16GB RAM 512GB SSD",
    slug: "lenovo-thinkpad-e14-gen-7-ultra-7-16gb-512gb",
    description: "Lenovo ThinkPad E14 Gen 7 laptop with Intel Core Ultra 7 processor, 16GB RAM and 512GB SSD.",
    price: 1650000,
    imageUrl: "/images/products/lenovo-thinkpad-e14-gen-7.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦1,650,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LEN-T14SG5-U7",
    name: "Lenovo ThinkPad T14s Gen 5 Core Ultra 7 16GB RAM 512GB SSD",
    slug: "lenovo-thinkpad-t14s-gen-5-ultra-7-16gb-512gb",
    description: "Lenovo ThinkPad T14s Gen 5 laptop with Intel Core Ultra 7 processor, 16GB RAM and 512GB SSD.",
    price: 1750000,
    imageUrl: "/images/products/lenovo-thinkpad-t14s-gen-5.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦1,750,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-DELL-PRO14-U5",
    name: "Dell Pro 14 Plus Core Ultra 5 16GB RAM 512GB SSD",
    slug: "dell-pro-14-plus-ultra-5-16gb-512gb",
    description: "Dell Pro 14 Plus laptop with Intel Core Ultra 5 processor, 16GB RAM and 512GB SSD.",
    price: 1500000,
    imageUrl: "/images/products/dell-pro-14-plus.webp",
    referencePriceNote: "Provisional Nigerian retail reference: approximately ₦1,500,000.",
  },


  // ADDITIONAL SMARTPHONES

  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-TEC-CAM40-256",
    name: "Tecno Camon 40 8GB RAM 256GB",
    slug: "tecno-camon-40-8gb-256gb",
    description:
      "Tecno Camon 40 smartphone with 8GB RAM, 256GB internal storage, 6.78-inch AMOLED 120Hz display and 50MP main camera. Brand-new device.",
    price: 345000,
    imageUrl: "/images/products/tecno-camon-40.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦345,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-INF-NOTE50-256",
    name: "Infinix Note 50 8GB RAM 256GB",
    slug: "infinix-note-50-8gb-256gb",
    description:
      "Infinix Note 50 smartphone with 8GB RAM, 256GB internal storage and a 6.78-inch AMOLED display. Brand-new device.",
    price: 311500,
    imageUrl: "/images/products/infinix-note-50.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦311,500.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-GOO-PIX9A-128",
    name: "Google Pixel 9a 8GB RAM 128GB",
    slug: "google-pixel-9a-8gb-128gb",
    description:
      "Google Pixel 9a smartphone with Google Tensor G4 processor, 8GB RAM, 128GB internal storage and a 6.3-inch Actua pOLED display. Brand-new device.",
    price: 699800,
    imageUrl: "/images/products/google-pixel-9a.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦699,800.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-APP-IP17-256",
    name: "Apple iPhone 17 256GB",
    slug: "apple-iphone-17-256gb",
    description:
      "Apple iPhone 17 with 256GB internal storage. Brand-new, factory-sealed device.",
    price: 1400000,
    imageUrl: "/images/products/apple-iphone-17.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦1,400,000.",
  },

  // MORE SMARTPHONES

  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-APP-IP16-128",
    name: "Apple iPhone 16 128GB",
    slug: "apple-iphone-16-128gb",
    description:
      "Apple iPhone 16 with A18 chip, 128GB storage, 6.1-inch Super Retina XDR display and 48MP Fusion main camera. Brand-new device.",
    price: 1050000,
    imageUrl: "/images/products/apple-iphone-16.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦1,050,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-APP-IP17P-256",
    name: "Apple iPhone 17 Pro 256GB",
    slug: "apple-iphone-17-pro-256gb",
    description:
      "Apple iPhone 17 Pro with A19 Pro chip, 256GB storage and 6.3-inch Super Retina XDR display. Brand-new device. Confirm regional SIM configuration before purchase.",
    price: 1780000,
    imageUrl: "/images/products/apple-iphone-17-pro.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦1,780,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-SAM-S25-256",
    name: "Samsung Galaxy S25 12GB RAM 256GB",
    slug: "samsung-galaxy-s25-12gb-256gb",
    description:
      "Samsung Galaxy S25 with Snapdragon 8 Elite for Galaxy processor, 12GB RAM and 256GB storage. Brand-new device.",
    price: 980000,
    imageUrl: "/images/products/samsung-galaxy-s25.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦980,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-TEC-SP40-256",
    name: "Tecno Spark 40 8GB RAM 256GB",
    slug: "tecno-spark-40-8gb-256gb",
    description:
      "Tecno Spark 40 smartphone with 8GB RAM, 256GB storage, MediaTek Helio G81 processor and 6.67-inch 120Hz display. Brand-new device.",
    price: 197000,
    imageUrl: "/images/products/tecno-spark-40.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦197,000.",
  },

  // TABLETS

  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-SAM-TABA9P-128",
    name: "Samsung Galaxy Tab A9+ 8GB RAM 128GB",
    slug: "samsung-galaxy-tab-a9-plus-8gb-128gb",
    description:
      "Samsung Galaxy Tab A9+ with 8GB RAM, 128GB storage, an 11-inch display and Snapdragon 695 processor. Brand-new device.",
    price: 420000,
    imageUrl: "/images/products/samsung-galaxy-tab-a9-plus.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦358,553–₦468,744.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-XIA-REDPAD2-256",
    name: "Xiaomi Redmi Pad 2 8GB RAM 256GB",
    slug: "xiaomi-redmi-pad-2-8gb-256gb",
    description:
      "Xiaomi Redmi Pad 2 with 8GB RAM, 256GB storage, an 11-inch 2.5K display and 9000mAh battery. Wi-Fi version. Brand-new device.",
    price: 400000,
    imageUrl: "/images/products/xiaomi-redmi-pad-2.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦380,000–₦422,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-APP-IPADA16-128",
    name: "Apple iPad 11th Generation A16 128GB Wi-Fi",
    slug: "apple-ipad-11th-generation-a16-128gb-wifi",
    description:
      "Apple iPad 11th generation with A16 chip, 128GB storage, 11-inch Liquid Retina display and Wi-Fi connectivity. Brand-new device.",
    price: 690000,
    imageUrl: "/images/products/apple-ipad-a16-11th-gen.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦580,000–₦750,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-SAM-TABS9FE-128",
    name: "Samsung Galaxy Tab S9 FE 128GB",
    slug: "samsung-galaxy-tab-s9-fe-128gb",
    description:
      "Samsung Galaxy Tab S9 FE with 128GB storage and an 10.9-inch display. Confirm the selected RAM and Wi-Fi or 5G configuration before purchase. Brand-new device.",
    price: 850000,
    imageUrl: "/images/products/samsung-galaxy-tab-s9-fe.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: retailer listings vary by RAM and storage configuration.",
  },


  // DESKTOP COMPUTERS

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-HP-PRO400G9-I5",
    name: "HP Pro 400 G9 Desktop Core i5 16GB RAM 512GB SSD",
    slug: "hp-pro-400-g9-desktop-core-i5-16gb-512gb",
    description:
      "HP Pro 400 G9 small-form-factor desktop computer with Intel Core i5-13500 processor, 16GB RAM and 512GB NVMe SSD. Brand-new device. Operating system configuration should be confirmed before purchase.",
    price: 1060000,
    imageUrl: "/images/products/hp-pro-400-g9-desktop.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦1,059,700.",
  },

  // MONITORS

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-HP-524SW-24",
    name: "HP Series 5 524sw 23.8-inch Full HD Monitor",
    slug: "hp-series-5-524sw-24-inch-monitor",
    description:
      "HP Series 5 524sw monitor with a 23.8-inch Full HD 1920 x 1080 display, anti-glare screen and slim micro-edge design. Brand-new device.",
    price: 235000,
    imageUrl: "/images/products/hp-series-5-524sw.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦235,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-DELL-S2425HSM",
    name: "Dell 24 Plus S2425HSM 23.8-inch Full HD Monitor",
    slug: "dell-24-plus-s2425hsm-monitor",
    description:
      "Dell 24 Plus S2425HSM monitor with a 23.8-inch Full HD 1920 x 1080 IPS display, 144Hz refresh rate, 1ms MPRT response time and built-in dual 3W speakers.",
    price: 245000,
    imageUrl: "/images/products/dell-s2425hsm.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦245,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-HP-24F-238",
    name: "HP 24f 23.8-inch Full HD IPS Monitor",
    slug: "hp-24f-238-inch-monitor",
    description:
      "HP 24f monitor with a 23.8-inch Full HD 1920 x 1080 IPS display, anti-glare screen, AMD FreeSync support and HDMI and VGA connectivity.",
    price: 193500,
    imageUrl: "/images/products/hp-24f-monitor.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦193,500.",
  },

  // COMPUTER ACCESSORIES

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LOG-MK270",
    name: "Logitech MK270 Wireless Keyboard and Mouse Combo",
    slug: "logitech-mk270-wireless-keyboard-mouse-combo",
    description:
      "Logitech MK270 wireless keyboard and mouse combo with a compact USB receiver and 2.4GHz wireless connectivity.",
    price: 32500,
    imageUrl: "/images/products/logitech-mk270.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦32,000–₦48,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LOG-M185",
    name: "Logitech M185 Wireless Mouse",
    slug: "logitech-m185-wireless-mouse",
    description:
      "Logitech M185 compact wireless optical mouse with a USB nano receiver and 2.4GHz wireless connection.",
    price: 16000,
    imageUrl: "/images/products/logitech-m185.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦14,919–₦18,300.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LOG-K120",
    name: "Logitech K120 Wired Keyboard",
    slug: "logitech-k120-wired-keyboard",
    description:
      "Logitech K120 full-size wired keyboard with a USB connection and spill-resistant design.",
    price: 18100,
    imageUrl: "/images/products/logitech-k120.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦18,100.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LOG-C270",
    name: "Logitech C270 HD Webcam",
    slug: "logitech-c270-hd-webcam",
    description:
      "Logitech C270 webcam supporting 720p HD video at 30 frames per second, with a built-in microphone and automatic light correction.",
    price: 30000,
    imageUrl: "/images/products/logitech-c270.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦26,500–₦32,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LOG-H390",
    name: "Logitech H390 USB Headset",
    slug: "logitech-h390-usb-headset",
    description:
      "Logitech H390 wired USB headset with a noise-cancelling microphone, padded headband and in-line audio controls.",
    price: 35000,
    imageUrl: "/images/products/logitech-h390.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦33,000–₦42,500.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LOG-G102",
    name: "Logitech G102 LIGHTSYNC Gaming Mouse",
    slug: "logitech-g102-lightsync-gaming-mouse",
    description:
      "Logitech G102 LIGHTSYNC wired gaming mouse with adjustable sensitivity up to 8,000 DPI and customizable RGB lighting.",
    price: 25000,
    imageUrl: "/images/products/logitech-g102-lightsync.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦25,000.",
  },

  // AUDIO EQUIPMENT

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-SON-WHCH520",
    name: "Sony WH-CH520 Wireless Headphones",
    slug: "sony-wh-ch520-wireless-headphones",
    description:
      "Sony WH-CH520 wireless on-ear headphones with Bluetooth connectivity, built-in microphone and up to 50 hours of battery life.",
    price: 56500,
    imageUrl: "/images/products/sony-wh-ch520.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦56,500–₦67,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-JBL-T510BT",
    name: "JBL Tune 510BT Wireless Headphones",
    slug: "jbl-tune-510bt-wireless-headphones",
    description:
      "JBL Tune 510BT wireless on-ear headphones featuring JBL Pure Bass sound, Bluetooth 5.0 and up to 40 hours of battery life.",
    price: 95000,
    imageUrl: "/images/products/jbl-tune-510bt.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦51,700–₦150,000. Confirm genuine stock and supplier pricing.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-SOU-R50I",
    name: "Soundcore by Anker R50i True Wireless Earbuds",
    slug: "soundcore-anker-r50i-wireless-earbuds",
    description:
      "Soundcore R50i true wireless earbuds with 10mm drivers, Bluetooth 5.3, up to 10 hours of playback per charge and up to 30 hours with the charging case.",
    price: 19200,
    imageUrl: "/images/products/soundcore-r50i.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦19,200.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-SOU-R50INC",
    name: "Soundcore by Anker R50i NC Wireless Earbuds",
    slug: "soundcore-anker-r50i-nc-wireless-earbuds",
    description:
      "Soundcore R50i NC true wireless earbuds with adaptive noise cancelling, 10mm drivers, Bluetooth connectivity and up to 45 hours of playback with the charging case when ANC is off.",
    price: 29000,
    imageUrl: "/images/products/soundcore-r50i-nc.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦29,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-JBL-GO4",
    name: "JBL Go 4 Portable Bluetooth Speaker",
    slug: "jbl-go-4-portable-bluetooth-speaker",
    description:
      "JBL Go 4 compact portable Bluetooth speaker with JBL Pro Sound, IP67 dustproof and waterproof rating and up to 7 hours of playtime.",
    price: 53000,
    imageUrl: "/images/products/jbl-go-4.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦53,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LOG-Z120",
    name: "Logitech Z120 USB Stereo Speakers",
    slug: "logitech-z120-usb-stereo-speakers",
    description:
      "Logitech Z120 compact stereo speakers with USB power, 3.5mm audio input and integrated volume control.",
    price: 25000,
    imageUrl: "/images/products/logitech-z120.webp",
    referencePriceNote:
      "Price requires Nigerian retailer confirmation before publication.",
  },

  // POWER BANKS

  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-ORA-Q21-20K",
    name: "Oraimo PowerNova Q21 20000mAh 22.5W Power Bank",
    slug: "oraimo-powernova-q21-20000mah",
    description:
      "Oraimo PowerNova Q21 power bank with 20000mAh capacity, 22.5W fast charging, QC3.0 and PD3.0 compatibility and a digital display.",
    price: 24000,
    imageUrl: "/images/products/oraimo-powernova-q21.webp",
    referencePriceNote:
      "Oraimo Nigeria official store reference: approximately ₦24,000.",
  },
  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-ORA-QF1-27K",
    name: "Oraimo PowerNova QF1 27000mAh 22.5W Power Bank",
    slug: "oraimo-powernova-qf1-27000mah",
    description:
      "Oraimo PowerNova QF1 power bank with 27000mAh capacity and 22.5W fast charging. Designed for charging compatible mobile devices.",
    price: 30000,
    imageUrl: "/images/products/oraimo-powernova-qf1.webp",
    referencePriceNote:
      "Oraimo Nigeria official store reference: approximately ₦30,000.",
  },

  // CHARGERS

  {
    categorySlug: "phones-tablets",
    sku: "EXE-PHO-SAM-EP-TA800-25W",
    name: "Samsung 25W USB-C Fast Charging Power Adapter",
    slug: "samsung-25w-usb-c-fast-charger-ep-ta800",
    description:
      "Samsung EP-TA800 25W USB-C power adapter supporting USB Power Delivery and Super Fast Charging on compatible devices. Check whether a USB-C cable is included in the selected package.",
    price: 12000,
    imageUrl: "/images/products/samsung-25w-usb-c-charger.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦7,000–₦18,499 depending on seller and package.",
  },

  // STORAGE

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-SAN-ULTRAFLAIR-128",
    name: "SanDisk Ultra Flair 128GB USB 3.0 Flash Drive",
    slug: "sandisk-ultra-flair-128gb-usb-3",
    description:
      "SanDisk Ultra Flair 128GB USB 3.0 flash drive with a metal casing and advertised read speeds of up to 150MB/s.",
    price: 17500,
    imageUrl: "/images/products/sandisk-ultra-flair-128gb.webp",
    referencePriceNote:
      "Nigerian retailer reference: approximately ₦17,500.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-WD-ELEMENTS-1TB",
    name: "WD Elements 1TB Portable External Hard Drive",
    slug: "wd-elements-1tb-portable-external-hard-drive",
    description:
      "Western Digital WD Elements portable external hard drive with 1TB storage capacity and USB 3.0 connectivity.",
    price: 70000,
    imageUrl: "/images/products/wd-elements-1tb.webp",
    referencePriceNote:
      "Nigerian retailer reference: approximately ₦70,000.",
  },

  // NETWORKING

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-TPL-ARCHERC6",
    name: "TP-Link Archer C6 AC1200 Dual-Band Wi-Fi Router",
    slug: "tp-link-archer-c6-ac1200-router",
    description:
      "TP-Link Archer C6 AC1200 dual-band Wi-Fi router with MU-MIMO, four external antennas, one Gigabit WAN port and four Gigabit LAN ports.",
    price: 52000,
    imageUrl: "/images/products/tp-link-archer-c6.webp",
    referencePriceNote:
      "Nigerian retailer references: approximately ₦35,000–₦55,500.",
  },

  // TELEVISIONS

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-43A5200F",
    name: "Hisense 43A5200F 43-inch Full HD LED TV",
    slug: "hisense-43a5200f-43-inch-full-hd-tv",
    description:
      "Hisense 43A5200F 43-inch Full HD LED television with 1920 x 1080 resolution and Dolby Digital Plus audio.",
    price: 273500,
    imageUrl: "/images/products/hisense-43a5200f.webp",
    referencePriceNote:
      "Zuarc Store reference: approximately ₦273,500. Listed with 2-year warranty.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-50A4Q",
    name: "Hisense 50A4Q 50-inch Full HD Smart TV",
    slug: "hisense-50a4q-50-inch-full-hd-smart-tv",
    description:
      "Hisense 50A4Q 50-inch Full HD LED Smart TV with VIDAA U9 smart platform.",
    price: 438500,
    imageUrl: "/images/products/hisense-50a4q.webp",
    referencePriceNote:
      "Zuarc Store reference: approximately ₦438,500. Listed with 2-year warranty.",
  },

  // REFRIGERATORS

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-205DRB",
    name: "Hisense 205DRB 205L Top Freezer Refrigerator",
    slug: "hisense-205drb-205l-refrigerator",
    description:
      "Hisense 205DRB top freezer refrigerator with 205-litre storage capacity and red exterior finish.",
    price: 356000,
    imageUrl: "/images/products/hisense-205drb.webp",
    referencePriceNote:
      "Zuarc Store reference: approximately ₦356,000. Listed with 2-year warranty.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-LG-GNB202SQIR",
    name: "LG GN-B202SQIR 205L Top Freezer Refrigerator",
    slug: "lg-gn-b202sqir-205l-refrigerator",
    description:
      "LG GN-B202SQIR top freezer refrigerator with 205-litre storage capacity.",
    price: 427500,
    imageUrl: "/images/products/lg-gn-b202sqir.webp",
    referencePriceNote:
      "Zuarc Store reference: approximately ₦427,500. Listed with 2-year warranty.",
  },

  // KITCHEN APPLIANCES

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-H20MOBS14",
    name: "Hisense H20MOBS14 20L 700W Microwave",
    slug: "hisense-h20mobs14-20l-microwave",
    description:
      "Hisense H20MOBS14 microwave oven with 20-litre capacity and 700W cooking power.",
    price: 86800,
    imageUrl: "/images/products/hisense-h20mobs14.webp",
    referencePriceNote:
      "Zuarc Store reference: approximately ₦86,800. Listed with 2-year warranty.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-15TBSSS1",
    name: "Hisense 15TBSSS1 1000W Blender 1.5L",
    slug: "hisense-15tbsss1-1000w-blender",
    description:
      "Hisense 15TBSSS1 kitchen blender with 1000W rated power and a 1.5-litre capacity.",
    price: 84000,
    imageUrl: "/images/products/hisense-15tbsss1-blender.webp",
    referencePriceNote:
      "Zuarc Store reference: approximately ₦84,000. Listed with 2-year warranty.",
  },

  // WASHING MACHINES

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-WSPA503-5KG",
    name: "Hisense WM-WSPA503 5kg Twin Tub Washing Machine",
    slug: "hisense-wspa503-5kg-twin-tub-washing-machine",
    description:
      "Hisense WM-WSPA503 5kg semi-automatic twin tub top-load washing machine with spin dryer. Brand-new appliance.",
    price: 150000,
    imageUrl: "/images/products/hisense-wspa503.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦150,000.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-WSQB753-75KG",
    name: "Hisense WSQB753 7.5kg Twin Tub Washing Machine",
    slug: "hisense-wsqb753-7-5kg-twin-tub-washing-machine",
    description:
      "Hisense WSQB753 7.5kg semi-automatic twin tub top-load washing machine with spin dryer. Brand-new appliance.",
    price: 185000,
    imageUrl: "/images/products/hisense-wsqb753.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦185,000.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-802WTJA-8KG",
    name: "Hisense WM802T-WTJA 8kg Automatic Top Load Washing Machine",
    slug: "hisense-wm802t-wtja-8kg-automatic-washing-machine",
    description:
      "Hisense WM802T-WTJA 8kg fully automatic top-load washing machine with smart control and adjustable water-level selection.",
    price: 310000,
    imageUrl: "/images/products/hisense-wm802t-wtja.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦310,000.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-WFQP7012T-7KG",
    name: "Hisense WFQP7012T 7kg Front Load Washing Machine",
    slug: "hisense-wfqp7012t-7kg-front-load-washing-machine",
    description:
      "Hisense WFQP7012T 7kg automatic front-load washing machine. Brand-new appliance.",
    price: 380000,
    imageUrl: "/images/products/hisense-wfqp7012t.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦380,000.",
  },

  // STANDING AND RECHARGEABLE FANS

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-MAX-5012PB-20",
    name: "Maxi 50-12PB 20-inch Standing Fan",
    slug: "maxi-50-12pb-20-inch-standing-fan",
    description:
      "Maxi 20-inch standing fan, model 50-12PB, in black finish. Listed with a one-year warranty.",
    price: 59900,
    imageUrl: "/images/products/maxi-50-12pb.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦59,900.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-MAX-FAN4525MRD-18",
    name: "Maxi FAN45-25MRD 18-inch Rechargeable Standing Fan",
    slug: "maxi-fan45-25mrd-18-inch-rechargeable-fan",
    description:
      "Maxi 18-inch rechargeable standing fan, model FAN45-25MRD. Listed with a one-year warranty.",
    price: 89500,
    imageUrl: "/images/products/maxi-fan45-25mrd.webp",
    referencePriceNote:
      "Provisional Nigerian retail reference: approximately ₦89,500.",
  },

  // AIR CONDITIONERS

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-LG-SPL15HPGENCOOLB-15HP",
    name: "LG 1.5HP Dual Inverter Split Air Conditioner",
    slug: "lg-1-5hp-dual-inverter-split-air-conditioner",
    description:
      "LG 1.5HP Dual Inverter split air conditioner with Gen-mode, model SPL 1.5HPGENCOOL-B.",
    price: 548500,
    imageUrl: "/images/products/lg-spl15hpgencoolb.webp",
    referencePriceNote:
      "Zuarc Store listing reference: ₦548,500. Installation may cost extra.",
  },

  // AIR FRYERS

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-H05AFBK1S3-5L",
    name: "Hisense H05AFBK1S3 5L Air Fryer",
    slug: "hisense-h05afbk1s3-5l-air-fryer",
    description:
      "Hisense 5-litre air fryer with 1500W power, model H05AFBK1S3.",
    price: 79000,
    imageUrl: "/images/products/hisense-h05afbk1s3.webp",
    referencePriceNote:
      "Zuarc Store listing reference: ₦79,000.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-MAX-50CCY-5L",
    name: "Maxi 50CCY 5L Air Fryer",
    slug: "maxi-50ccy-5l-air-fryer",
    description:
      "Maxi 5-litre air fryer in black finish, model 50CCY.",
    price: 69000,
    imageUrl: "/images/products/maxi-50ccy.webp",
    referencePriceNote:
      "Zuarc Store listing reference: ₦69,000.",
  },

  // KITCHEN APPLIANCES

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-H17KSSS2-17L",
    name: "Hisense H17KSSS2 1.7L Stainless Steel Electric Kettle",
    slug: "hisense-h17ksss2-1-7l-electric-kettle",
    description:
      "Hisense 1.7-litre stainless steel electric kettle with 2200W power, model H17KSSS2.",
    price: 48000,
    imageUrl: "/images/products/hisense-h17ksss2.webp",
    referencePriceNote:
      "Zuarc Store listing reference: ₦48,000.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-H48TOSS20S3-48L",
    name: "Hisense H48TOSS20S3 48L Toaster Oven",
    slug: "hisense-h48toss20s3-48l-toaster-oven",
    description:
      "Hisense 48-litre toaster oven with 2000W power, model H48TOSS20S3.",
    price: 132000,
    imageUrl: "/images/products/hisense-h48toss20s3.webp",
    referencePriceNote:
      "Zuarc Store listing reference: ₦132,000.",
  },

  // AIR CONDITIONERS

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-SPL15HCAS",
    name: "Hisense 1.5HP Inverter Split Air Conditioner",
    slug: "hisense-spl15hcas-1-5hp-inverter-air-conditioner",
    description:
      "Hisense SPL15HCAS 1.5HP inverter split air conditioner in black finish. Listed with a two-year warranty.",
    price: 448400,
    imageUrl: "/images/products/hisense-spl15hcas.webp",
    referencePriceNote:
      "Zuarc Store listing: ₦448,400. Installation is listed separately.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-SPL15COPPER",
    name: "Hisense 1.5HP Copper Gold Fin Split Air Conditioner",
    slug: "hisense-1-5hp-copper-gold-fin-air-conditioner",
    description:
      "Hisense 1.5HP split air conditioner with Copper Gold Fin specification. Listed with a two-year warranty.",
    price: 350500,
    imageUrl: "/images/products/hisense-spl15-copper.webp",
    referencePriceNote:
      "Zuarc Store listing: ₦350,500. Installation is listed separately.",
  },

  // AIR FRYERS

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-H06AFBK1S3",
    name: "Hisense 6L 1700W Air Fryer",
    slug: "hisense-h06afbk1s3-6l-air-fryer",
    description:
      "Hisense H06AFBK1S3 6-litre air fryer with 1700W power capacity. Listed with a two-year warranty.",
    price: 89000,
    imageUrl: "/images/products/hisense-h06afbk1s3.webp",
    referencePriceNote:
      "Zuarc Store listing: ₦89,000.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HIS-H08BK2S2",
    name: "Hisense 8L Dual Basket Air Fryer",
    slug: "hisense-h08bk2s2-8l-dual-basket-air-fryer",
    description:
      "Hisense H08BK2S2 8-litre dual basket air fryer. Listed with a two-year warranty.",
    price: 123000,
    imageUrl: "/images/products/hisense-h08bk2s2.webp",
    referencePriceNote:
      "Zuarc Store listing: ₦123,000.",
  },

  // KITCHEN APPLIANCES

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-MAX-MJFP60D1",
    name: "Maxi 800W 1.5L Food Processor",
    slug: "maxi-mj-fp60d1-800w-food-processor",
    description:
      "Maxi MJ-FP60D1 food processor with 800W motor power and 1.5-litre capacity. Listed with a one-year warranty.",
    price: 85000,
    imageUrl: "/images/products/maxi-mj-fp60d1.webp",
    referencePriceNote:
      "Zuarc Store listing: ₦85,000.",
  },

  // OFFICE FURNITURE

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-NEC-NET-CHAIR",
    name: "Neclinks Net Office Chair",
    slug: "neclinks-net-office-chair",
    description:
      "Net office chair from Neclinks Nigeria. Suitable for home offices and everyday workspace seating.",
    price: 45000,
    imageUrl: "/images/products/neclinks-net-office-chair.webp",
    referencePriceNote:
      "Neclinks Nigeria listing: ₦45,000.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-NEC-EXEC-COMPUTER-TABLE",
    name: "Neclinks Executive Computer Table",
    slug: "neclinks-executive-computer-table",
    description:
      "Executive computer table from Neclinks Nigeria for home and office workspaces.",
    price: 75000,
    imageUrl: "/images/products/neclinks-executive-computer-table.webp",
    referencePriceNote:
      "Neclinks Nigeria listing: ₦75,000.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-NEC-METAL-BOOKSHELF",
    name: "Neclinks Metal Bookshelf",
    slug: "neclinks-metal-bookshelf",
    description:
      "Metal bookshelf from Neclinks Nigeria for organizing books, documents and household items.",
    price: 160000,
    imageUrl: "/images/products/neclinks-metal-bookshelf.webp",
    referencePriceNote:
      "Neclinks Nigeria listing: ₦160,000.",
  },

  // LIVING ROOM FURNITURE

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-JUM-HOMELY-CENTER-TABLE",
    name: "Homely Center Coffee Table",
    slug: "homely-center-coffee-table",
    description:
      "Homely center table with open-layer book storage, suitable for living rooms and home offices.",
    price: 65550,
    imageUrl: "/images/products/homely-center-coffee-table.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦65,550.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-NEC-TURKEY-TABLE",
    name: "Neclinks Turkey Center Table",
    slug: "neclinks-turkey-center-table",
    description:
      "Turkey-style center table from Neclinks Nigeria for living room furnishing.",
    price: 430000,
    imageUrl: "/images/products/neclinks-turkey-center-table.webp",
    referencePriceNote:
      "Neclinks Nigeria listing: ₦430,000.",
  },

  // STORAGE FURNITURE

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-NEC-WOOD-BOOKSHELF-2IN1",
    name: "Neclinks Wooden Bookshelf 2-in-1",
    slug: "neclinks-wooden-bookshelf-2-in-1",
    description:
      "Two-in-one wooden bookshelf from Neclinks Nigeria for home and office storage.",
    price: 300000,
    imageUrl: "/images/products/neclinks-wooden-bookshelf-2-in-1.webp",
    referencePriceNote:
      "Neclinks Nigeria listing: ₦300,000.",
  },

  // BEDROOM — WINCO FOAM MATTRESSES

  {
    categorySlug: "home-living",
    sku: "EXE-HOM-WIN-DELIGHT-456-8",
    name: "Winco Delight 4.5 x 6 Mattress — 8 Inch",
    slug: "winco-delight-4-5x6-8-inch-mattress",
    description:
      "Winco Delight medium-firm foam mattress, measuring 4.5 x 6 feet and 8 inches thick. Suitable for sleepers up to 90kg. Includes a 2-year warranty under applicable terms.",
    price: 127500,
    imageUrl: "/images/products/winco-delight-mattress.webp",
    referencePriceNote:
      "Winco official price guide: ₦127,500.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-WIN-MERIT-456-8",
    name: "Winco Merit 4.5 x 6 Mattress — 8 Inch",
    slug: "winco-merit-4-5x6-8-inch-mattress",
    description:
      "Winco Merit medium-firm foam mattress, measuring 4.5 x 6 feet and 8 inches thick. Suitable for sleepers up to 90kg. Includes a 2-year warranty under applicable terms.",
    price: 131400,
    imageUrl: "/images/products/winco-merit-mattress.webp",
    referencePriceNote:
      "Winco official price guide: ₦131,400.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-WIN-ELEGANT-456-8",
    name: "Winco Elegant 4.5 x 6 Mattress — 8 Inch",
    slug: "winco-elegant-4-5x6-8-inch-mattress",
    description:
      "Winco Elegant firm semi-orthopedic foam mattress, measuring 4.5 x 6 feet and 8 inches thick. Suitable for sleepers up to 100kg. Includes a 3-year warranty under applicable terms.",
    price: 171200,
    imageUrl: "/images/products/winco-elegant-mattress.webp",
    referencePriceNote:
      "Winco official price guide: ₦171,200.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-WIN-ROYALE-456-8",
    name: "Winco Royale 4.5 x 6 Mattress — 8 Inch",
    slug: "winco-royale-4-5x6-8-inch-mattress",
    description:
      "Winco Royale pocket-spring mattress with pillow top, measuring 4.5 x 6 feet and 8 inches thick. Medium feel. Includes a 3-year warranty under applicable terms.",
    price: 166700,
    imageUrl: "/images/products/winco-royale-mattress.webp",
    referencePriceNote:
      "Winco official price guide: ₦166,700.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-WIN-GRANDEUR-56-10",
    name: "Winco Grandeur Queen Mattress — 5 x 6, 10 Inch",
    slug: "winco-grandeur-5x6-10-inch-queen-mattress",
    description:
      "Winco Grandeur semi-orthopedic foam mattress, measuring 5 x 6 feet and 10 inches thick. Suitable for sleepers up to 120kg. Includes a 5-year warranty under applicable terms.",
    price: 261800,
    imageUrl: "/images/products/winco-grandeur-mattress.webp",
    referencePriceNote:
      "Winco official price guide: ₦261,800.",
  },
  {
    categorySlug: "home-living",
    sku: "EXE-HOM-HOG-AKALA-BED-46",
    name: "Akala Black Tufted Bed Frame with Mattress — 4 x 6",
    slug: "akala-black-tufted-bed-frame-with-mattress-4x6",
    description:
      "Akala black upholstered bed frame with matching 4 x 6 feet mattress. Features a padded tufted headboard.",
    price: 400000,
    imageUrl: "/images/products/akala-black-tufted-bed.webp",
    referencePriceNote:
      "HOG Furniture listing: ₦400,000. Delivery fee extra.",
  },

  // MEN'S FASHION — FOOTWEAR

  {
    categorySlug: "fashion",
    sku: "EXE-FAS-STZ-BLACK-KNIT-SLIPON",
    name: "Men's Black Knit Slip-On Sneakers",
    slug: "mens-black-knit-slip-on-sneakers",
    description:
      "Black knit slip-on sneakers with a lightweight casual design for everyday wear.",
    price: 58800,
    imageUrl: "/images/products/mens-black-knit-slip-on.webp",
    referencePriceNote:
      "Steezu listing: ₦58,800. Confirm available sizes before listing.",
  },
  {
    categorySlug: "fashion",
    sku: "EXE-FAS-STZ-BLACK-PEBBLED-SNEAKERS",
    name: "Black Pebbled Leather Sneakers",
    slug: "black-pebbled-leather-sneakers",
    description:
      "Black pebbled-texture casual sneakers for everyday outfits.",
    price: 37000,
    imageUrl: "/images/products/black-pebbled-leather-sneakers.webp",
    referencePriceNote:
      "Steezu listing: ₦37,000. Confirm available sizes before listing.",
  },
  {
    categorySlug: "fashion",
    sku: "EXE-FAS-STZ-TRIPLE-BLACK-RUNNER",
    name: "Triple Black Men's Running Sneakers",
    slug: "triple-black-mens-running-sneakers",
    description:
      "Triple-black men's running-style sneakers designed for casual and active everyday use.",
    price: 52500,
    imageUrl: "/images/products/triple-black-running-sneakers.webp",
    referencePriceNote:
      "Steezu listing: ₦52,500. Confirm available sizes before listing.",
  },
  {
    categorySlug: "fashion",
    sku: "EXE-FAS-STZ-BROWN-SLIPON-LOAFERS",
    name: "Brown Slip-On Casual Sneakers and Loafers",
    slug: "brown-slip-on-casual-sneakers-loafers",
    description:
      "Brown slip-on casual footwear combining a relaxed sneaker-inspired look with loafer styling.",
    price: 58800,
    imageUrl: "/images/products/brown-slip-on-loafers.webp",
    referencePriceNote:
      "Steezu listing: ₦58,800. Confirm available sizes before listing.",
  },

  // MEN'S FASHION — CLOTHING

  {
    categorySlug: "fashion",
    sku: "EXE-FAS-STZ-CHARCOAL-CARGO-TROUSERS",
    name: "Men's Charcoal Drawstring Cargo Trousers",
    slug: "mens-charcoal-drawstring-cargo-trousers",
    description:
      "Charcoal men's cargo trousers with a drawstring waist and practical everyday styling.",
    price: 25200,
    imageUrl: "/images/products/charcoal-cargo-trousers.webp",
    referencePriceNote:
      "Steezu listing: ₦25,200. Confirm available sizes before listing.",
  },

  // BAGS AND ACCESSORIES

  {
    categorySlug: "bags-accessories",
    sku: "EXE-BAG-STZ-BROWN-FABRIC-CROSSBODY",
    name: "Brown Fabric Crossbody Bag",
    slug: "brown-fabric-crossbody-bag",
    description:
      "Brown fabric crossbody bag with a front zip pocket for carrying everyday essentials.",
    price: 24800,
    imageUrl: "/images/products/brown-fabric-crossbody-bag.webp",
    referencePriceNote:
      "Steezu listing: ₦24,800.",
  },

  // WOMEN'S FASHION — DRESSES AND CO-ORDINATED SETS

  {
    categorySlug: "fashion",
    sku: "EXE-FAS-JAN-ROBBIE-SET",
    name: "JANASH Robbie Set",
    slug: "janash-robbie-set",
    description:
      "Women's ready-to-wear Robbie coordinated outfit set from JANASH.",
    price: 40000,
    imageUrl: "/images/products/janash-robbie-set.webp",
    referencePriceNote:
      "JANASH listing: ₦40,000. Confirm available sizes and colours.",
  },
  {
    categorySlug: "fashion",
    sku: "EXE-FAS-JAN-NAYAH-SET",
    name: "JANASH Nayah Set",
    slug: "janash-nayah-set",
    description:
      "Women's ready-to-wear Nayah coordinated outfit set from JANASH.",
    price: 40000,
    imageUrl: "/images/products/janash-nayah-set.webp",
    referencePriceNote:
      "JANASH listing: ₦40,000. Confirm available sizes and colours.",
  },
  {
    categorySlug: "fashion",
    sku: "EXE-FAS-JAN-SUGAR-SET",
    name: "JANASH Sugar Set",
    slug: "janash-sugar-set",
    description:
      "Women's ready-to-wear Sugar outfit set from JANASH.",
    price: 35000,
    imageUrl: "/images/products/janash-sugar-set.webp",
    referencePriceNote:
      "JANASH listing: ₦35,000. Confirm available sizes and colours.",
  },
  {
    categorySlug: "fashion",
    sku: "EXE-FAS-JAN-TARI-LEGGINGS",
    name: "JANASH Tari Leggings",
    slug: "janash-tari-leggings",
    description:
      "Women's Tari leggings from the JANASH ready-to-wear collection.",
    price: 20000,
    imageUrl: "/images/products/janash-tari-leggings.webp",
    referencePriceNote:
      "JANASH listing: ₦20,000. Confirm available sizes and colours.",
  },
  {
    categorySlug: "fashion",
    sku: "EXE-FAS-JAN-TUTU-DRESS",
    name: "JANASH Tutu Dress",
    slug: "janash-tutu-dress",
    description:
      "Women's Tutu Dress from the JANASH ready-to-wear collection.",
    price: 40000,
    imageUrl: "/images/products/janash-tutu-dress.webp",
    referencePriceNote:
      "JANASH listing: ₦40,000. Confirm available sizes and colours.",
  },
  {
    categorySlug: "fashion",
    sku: "EXE-FAS-JAN-MAFFY-DRESS",
    name: "JANASH Maffy Dress",
    slug: "janash-maffy-dress",
    description:
      "Women's Maffy Dress from the JANASH ready-to-wear collection.",
    price: 57000,
    imageUrl: "/images/products/janash-maffy-dress.webp",
    referencePriceNote:
      "JANASH listing: ₦57,000. Confirm available sizes and colours.",
  },

  // WOMEN'S HANDBAGS

  {
    categorySlug: "bags-accessories",
    sku: "EXE-BAG-DRE-699253",
    name: "Taupe Hardware Handbag",
    slug: "taupe-hardware-handbag",
    description:
      "Elegant taupe handbag with a top handle, detachable shoulder strap and crystal clasp. Available in multiple colours.",
    price: 22500,
    imageUrl: "/images/products/taupe-hardware-handbag.webp",
    referencePriceNote:
      "D_REAL WORLD ESSENTIALS listing, SKU-699253: ₦22,500.",
  },
  {
    categorySlug: "bags-accessories",
    sku: "EXE-BAG-DRE-338741",
    name: "Red and Black Luxe Handbag",
    slug: "red-black-luxe-handbag",
    description:
      "Two-tone red and black handbag with gold hardware and a detachable shoulder strap.",
    price: 15000,
    imageUrl: "/images/products/product-placeholder.svg",
    referencePriceNote:
      "D_REAL WORLD ESSENTIALS listing, SKU-338741: ₦15,000.",
  },
  {
    categorySlug: "bags-accessories",
    sku: "EXE-BAG-DRE-610812",
    name: "Zuri Noir Quilted Crossbody Bag",
    slug: "zuri-noir-quilted-crossbody-bag",
    description:
      "Two-piece quilted crossbody handbag with a matching mini round pouch. Available in multiple colours.",
    price: 7000,
    imageUrl: "/images/products/zuri-noir-crossbody-bag.webp",
    referencePriceNote:
      "D_REAL WORLD ESSENTIALS listing, SKU-610812: ₦7,000.",
  },
  {
    categorySlug: "bags-accessories",
    sku: "EXE-BAG-DRE-769304",
    name: "Four-in-One Bucket Bag Set",
    slug: "four-in-one-bucket-bag-set",
    description:
      "Four-piece women's bag set containing a bucket tote, crossbody bag, wristlet pouch and card holder.",
    price: 14000,
    imageUrl: "/images/products/four-in-one-bucket-bag-set.webp",
    referencePriceNote:
      "D_REAL WORLD ESSENTIALS listing, SKU-769304: ₦14,000.",
  },

  // WOMEN'S FOOTWEAR

  {
    categorySlug: "fashion",
    sku: "EXE-FAS-DRE-235274",
    name: "Women's Casual Slippers",
    slug: "womens-casual-slippers",
    description:
      "Women's casual everyday slippers. Available in multiple colours and sizes.",
    price: 11500,
    imageUrl: "/images/products/womens-casual-slippers.webp",
    referencePriceNote:
      "D_REAL WORLD ESSENTIALS listing, SKU-235274: ₦11,500.",
  },
  {
    categorySlug: "fashion",
    sku: "EXE-FAS-DRE-326480",
    name: "Women's Casual Sneakers",
    slug: "womens-casual-sneakers",
    description:
      "Casual women's sneakers available in multiple colours and sizes.",
    price: 18500,
    imageUrl: "/images/products/womens-casual-sneakers.webp",
    referencePriceNote:
      "D_REAL WORLD ESSENTIALS listing, SKU-326480: ₦18,500.",
  },

  // BEAUTY — SKINCARE

  {
    categorySlug: "beauty",
    sku: "EXE-BEA-NIV-RICH-LOTION-400",
    name: "NIVEA Rich Nourishing Body Lotion 400ml",
    slug: "nivea-rich-nourishing-body-lotion-400ml",
    description:
      "NIVEA Rich Nourishing body lotion for women in a 400ml bottle. Designed for everyday skin moisturisation.",
    price: 7840,
    imageUrl: "/images/products/nivea-rich-nourishing-lotion.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦7,840 for a pack of two. Confirm single-unit pricing before listing.",
  },
  {
    categorySlug: "beauty",
    sku: "EXE-BEA-NIV-SUN-SPF50-50",
    name: "NIVEA Sun UV Face Shine Control SPF 50 50ml",
    slug: "nivea-sun-uv-face-shine-control-spf50-50ml",
    description:
      "NIVEA Sun UV Face Shine Control sunscreen with SPF 50 protection, 50ml.",
    price: 9185,
    imageUrl: "/images/products/nivea-sun-spf50.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦9,185.",
  },

  // BEAUTY — BODY CARE

  {
    categorySlug: "beauty",
    sku: "EXE-BEA-NIV-DEEP-SHOWER-500",
    name: "NIVEA Men Deep Shower Gel 500ml",
    slug: "nivea-men-deep-shower-gel-500ml",
    description:
      "NIVEA Men Deep shower gel in a 500ml bottle for everyday bathing.",
    price: 6700,
    imageUrl: "/images/products/nivea-men-deep-shower-gel.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦6,700.",
  },
  {
    categorySlug: "beauty",
    sku: "EXE-BEA-DET-PINK-SOAP-6",
    name: "Dettol Pink Glow Soap 70g — Pack of 6",
    slug: "dettol-pink-glow-soap-70g-pack-of-6",
    description:
      "Dettol Pink Glow bathing soap, six 70g bars in one pack.",
    price: 3745,
    imageUrl: "/images/products/dettol-pink-glow-soap.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦3,745 per pack.",
  },

  // BEAUTY — HAIRCARE AND GROOMING

  {
    categorySlug: "beauty",
    sku: "EXE-BEA-ORA-EASYCUT-CLIPPER",
    name: "Oraimo EasyCut Rechargeable Hair Clipper",
    slug: "oraimo-easycut-rechargeable-hair-clipper",
    description:
      "Oraimo EasyCut rechargeable hair clipper with adjustable lever and powerful motor for personal grooming.",
    price: 19600,
    imageUrl: "/images/products/oraimo-easycut-clipper.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦19,600. Confirm model variant and warranty.",
  },
  {
    categorySlug: "beauty",
    sku: "EXE-BEA-ITEL-IHC33PRO",
    name: "itel IHC-33Pro Classic 2 Pro Hair Clipper",
    slug: "itel-ihc-33pro-classic-2-pro-hair-clipper",
    description:
      "itel IHC-33Pro rechargeable hair clipper with 7000RPM motor, LED display, 2000mAh battery and USB Type-C charging.",
    price: 19082,
    imageUrl: "/images/products/itel-ihc-33pro-clipper.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦19,082.",
  },

  // BEAUTY — HAIR STYLING APPLIANCES

  {
    categorySlug: "beauty",
    sku: "EXE-BEA-NOV-PRO-HAND-DRYER",
    name: "Nova Professional Hand Hair Dryer",
    slug: "nova-professional-hand-hair-dryer",
    description:
      "Nova professional handheld hair dryer with styling accessories for home hair care.",
    price: 17499,
    imageUrl: "/images/products/nova-professional-hand-dryer.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦17,499. Confirm wattage and included accessories.",
  },
  {
    categorySlug: "beauty",
    sku: "EXE-BEA-NOV-2000W-DRYER",
    name: "Nova 2000W Professional Hair Dryer",
    slug: "nova-2000w-professional-hair-dryer",
    description:
      "Nova professional 2000W handheld hair dryer for home and personal hair styling.",
    price: 9000,
    imageUrl: "/images/products/nova-2000w-hair-dryer.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦9,000.",
  },
  {
    categorySlug: "beauty",
    sku: "EXE-BEA-SON-SN5250-DRYER-BRUSH",
    name: "Sonar SN-5250 One-Step Hair Dryer Brush",
    slug: "sonar-sn-5250-one-step-hair-dryer-brush",
    description:
      "Sonar SN-5250 one-step hair dryer and styling brush for drying and styling hair.",
    price: 18000,
    imageUrl: "/images/products/sonar-sn5250-dryer-brush.webp",
    referencePriceNote:
      "Jumia Nigeria listing: approximately ₦18,000. Confirm exact model and accessories.",
  },

  // BEAUTY — MAKEUP ACCESSORIES

  {
    categorySlug: "beauty",
    sku: "EXE-BEA-MUP-8PC-BRUSH-SET",
    name: "8-Piece Makeup Brush Set with Storage Bag",
    slug: "8-piece-makeup-brush-set-with-storage-bag",
    description:
      "Eight-piece makeup brush collection with a portable storage bag for applying concealer, powder and other cosmetics.",
    price: 1260,
    imageUrl: "/images/products/8-piece-makeup-brush-set.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦1,260. Confirm brush count and set contents.",
  },
  {
    categorySlug: "beauty",
    sku: "EXE-BEA-BUY-ELECTRIC-BRUSH-CLEANER",
    name: "Electric Makeup Brush Cleaner",
    slug: "electric-makeup-brush-cleaner",
    description:
      "Electric makeup brush cleaning device designed to help clean cosmetic brushes.",
    price: 8500,
    imageUrl: "/images/products/electric-makeup-brush-cleaner.webp",
    referencePriceNote:
      "BUYORA listing: ₦8,500.",
  },
  {
    categorySlug: "beauty",
    sku: "EXE-BEA-BUY-LED-MIRROR",
    name: "LED Makeup Mirror with Touch Light",
    slug: "led-makeup-mirror-with-touch-light",
    description:
      "LED makeup mirror with touch-controlled lighting for makeup application and personal grooming.",
    price: 16500,
    imageUrl: "/images/products/led-makeup-mirror.webp",
    referencePriceNote:
      "BUYORA listing: ₦16,500.",
  },

  // ELECTRONICS — STORAGE AND CONNECTIVITY

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-HP-V210W-32GB",
    name: "HP V210W 32GB USB Flash Drive",
    slug: "hp-v210w-32gb-usb-flash-drive",
    description:
      "HP V210W 32GB alloy mini USB flash drive for storing and transferring files between compatible computers and devices.",
    price: 8250,
    imageUrl: "/images/products/hp-v210w-32gb.webp",
    referencePriceNote:
      "iCamlight Stores listing: ₦8,250.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-SAN-OTG-TYPEC-64GB",
    name: "SanDisk 64GB USB Type-C OTG Flash Drive",
    slug: "sandisk-64gb-usb-type-c-otg-flash-drive",
    description:
      "SanDisk 64GB OTG flash drive with USB Type-C connectivity for transferring files between compatible phones, tablets and computers.",
    price: 7260,
    imageUrl: "/images/products/sandisk-otg-typec-64gb.webp",
    referencePriceNote:
      "iCamlight Stores listing: ₦7,260.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-SAN-DUAL-OTG-128GB",
    name: "SanDisk 128GB Dual USB 3.0 OTG Flash Drive",
    slug: "sandisk-128gb-dual-usb-otg-flash-drive",
    description:
      "SanDisk 128GB dual-interface OTG flash drive for transferring files between compatible mobile devices and computers.",
    price: 9680,
    imageUrl: "/images/products/sandisk-dual-otg-128gb.webp",
    referencePriceNote:
      "iCamlight Stores listing: ₦9,680.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-APL-USBC-HDMI",
    name: "Apple USB-C to HDMI Cable",
    slug: "apple-usb-c-to-hdmi-cable",
    description:
      "USB-C to HDMI cable listed by iCamlight Stores for connecting compatible USB-C devices to HDMI displays. Confirm compatibility and whether it is an original Apple accessory before sale.",
    price: 8250,
    imageUrl: "/images/products/apple-usbc-hdmi-cable.webp",
    referencePriceNote:
      "iCamlight Stores listing: ₦8,250. Brand authenticity and specifications require confirmation.",
  },

  // ELECTRONICS — COMPUTER PERIPHERALS

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-HP-200-2HU82AA",
    name: "HP 200 Red Wireless Mouse",
    slug: "hp-200-red-wireless-mouse-2hu82aa",
    description:
      "HP 200 red wireless mouse, model 2HU82AA, for compatible desktop and laptop computers.",
    price: 13200,
    imageUrl: "/images/products/hp-200-red-wireless-mouse.webp",
    referencePriceNote:
      "iCamlight Stores listing: ₦13,200.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-LDNIO-P2108-USB-HUB",
    name: "LDNIO P-2108 8-Port USB Hub",
    slug: "ldnio-p2108-8-port-usb-hub",
    description:
      "LDNIO P-2108 eight-port USB hub for expanding available USB connections on compatible computers.",
    price: 5000,
    imageUrl: "/images/products/ldnio-p2108-usb-hub.webp",
    referencePriceNote:
      "Prudent IT Resources listing: ₦5,000.",
  },

  // ELECTRONICS — UNINTERRUPTIBLE POWER SUPPLIES

  {
    categorySlug: "electronics",
    sku: "EXE-ELE-BLU-UPS-650VA",
    name: "BlueGate 650VA UPS",
    slug: "bluegate-650va-ups",
    description:
      "BlueGate 650VA offline uninterruptible power supply with surge protection and intelligent battery management for compatible home and office equipment.",
    price: 46800,
    imageUrl: "/images/products/bluegate-650va-ups.webp",
    referencePriceNote:
      "BlueGate Direct listing: ₦46,800.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-MER-ELITE-650PRO",
    name: "Mercury Elite 650 Pro UPS",
    slug: "mercury-elite-650-pro-ups",
    description:
      "Mercury Elite 650 Pro 650VA UPS with 390W rated output, automatic voltage regulation and overload protection.",
    price: 63500,
    imageUrl: "/images/products/mercury-elite-650-pro-ups.webp",
    referencePriceNote:
      "Electric Mall listing: ₦63,500.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-APC-BV650",
    name: "APC Easy UPS BV 650VA",
    slug: "apc-easy-ups-bv-650va",
    description:
      "APC Easy UPS BV 650VA standby UPS with automatic voltage regulation and 375W output capacity for compatible computers and networking equipment.",
    price: 88550,
    imageUrl: "/images/products/apc-easy-ups-bv650.webp",
    referencePriceNote:
      "PC Place Nigeria listing: ₦88,550.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-APC-BV800",
    name: "APC Easy UPS BV 800VA",
    slug: "apc-easy-ups-bv-800va",
    description:
      "APC Easy UPS BV 800VA with automatic voltage regulation and 450W output capacity for compatible home and office electronics.",
    price: 143000,
    imageUrl: "/images/products/apc-easy-ups-bv800.webp",
    referencePriceNote:
      "PC Place Nigeria listing: ₦143,000.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-MER-MAV850",
    name: "Mercury Maverick MAV850 850VA UPS",
    slug: "mercury-maverick-mav850-850va-ups",
    description:
      "Mercury Maverick MAV850 850VA line-interactive UPS with automatic voltage regulation and 480W output capacity.",
    price: 60950,
    imageUrl: "/images/products/mercury-maverick-mav850.webp",
    referencePriceNote:
      "PC Place Nigeria listing: ₦60,950.",
  },
  {
    categorySlug: "electronics",
    sku: "EXE-ELE-APC-BVX1200LI",
    name: "APC Easy UPS BVX 1200VA",
    slug: "apc-easy-ups-bvx1200li-1200va",
    description:
      "APC BVX1200LI 1200VA line-interactive UPS with 650W output, automatic voltage regulation, six AC outlets and battery backup.",
    price: 294752,
    imageUrl: "/images/products/apc-bvx1200li.webp",
    referencePriceNote:
      "Chert Nigeria listing: ₦294,752.",
  },

  // SPORTS — FITNESS AND EXERCISE

  {
    categorySlug: "sports",
    sku: "EXE-SPT-JUM-YOGA-MAT-4MM",
    name: "Jumbo Sports 4mm Yoga Mat",
    slug: "jumbo-sports-4mm-yoga-mat",
    description:
      "4mm exercise and yoga mat for stretching, floor exercises and home workouts.",
    price: 17400,
    imageUrl: "/images/products/jumbo-yoga-mat-4mm.webp",
    referencePriceNote:
      "Jumbo Sports listing: ₦17,400.",
  },
  {
    categorySlug: "sports",
    sku: "EXE-SPT-JUM-YOGA-BALL-75CM",
    name: "Jumbo Sports 75cm Exercise Yoga Ball",
    slug: "jumbo-sports-75cm-exercise-yoga-ball",
    description:
      "75cm smooth PVC exercise ball for fitness routines, stretching and balance exercises.",
    price: 16500,
    imageUrl: "/images/products/jumbo-yoga-ball-75cm.webp",
    referencePriceNote:
      "Jumbo Sports listing: ₦16,500.",
  },
  {
    categorySlug: "sports",
    sku: "EXE-SPT-JUM-SKIP-MECHANICAL",
    name: "Jumbo Sports Mechanical Counting Skipping Rope",
    slug: "jumbo-sports-mechanical-counting-skipping-rope",
    description:
      "Skipping rope with a mechanical counter for tracking repetitions during fitness and cardio workouts.",
    price: 5000,
    imageUrl: "/images/products/jumbo-mechanical-skipping-rope.webp",
    referencePriceNote:
      "Jumbo Sports listing: ₦5,000.",
  },
  {
    categorySlug: "sports",
    sku: "EXE-SPT-JUM-SKIP-WEIGHTED",
    name: "Jumbo Sports Weighted Skipping Rope",
    slug: "jumbo-sports-weighted-skipping-rope",
    description:
      "Weighted skipping rope for cardio training, coordination and endurance workouts.",
    price: 10500,
    imageUrl: "/images/products/jumbo-weighted-skipping-rope.webp",
    referencePriceNote:
      "Jumbo Sports listing: ₦10,500.",
  },
  {
    categorySlug: "sports",
    sku: "EXE-SPT-JUM-RESIST-HIP-3IN1",
    name: "Jumbo Sports 3-in-1 Hip Resistance Band",
    slug: "jumbo-sports-3-in-1-hip-resistance-band",
    description:
      "Three-in-one resistance stretch band set for hip, leg and lower-body exercise routines.",
    price: 20000,
    imageUrl: "/images/products/jumbo-3-in-1-hip-resistance-band.webp",
    referencePriceNote:
      "Jumbo Sports listing: ₦20,000.",
  },
  {
    categorySlug: "sports",
    sku: "EXE-SPT-LIV-NEO-DUMBBELL-3KG",
    name: "LiveUp Neoprene Dumbbells 3kg x 2",
    slug: "liveup-neoprene-dumbbells-3kg-pair",
    description:
      "Pair of 3kg LiveUp neoprene-coated dumbbells for strength training, aerobics and home workouts.",
    price: 35000,
    imageUrl: "/images/products/liveup-neoprene-dumbbells-3kg.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦35,000 per pair.",
  },

  // TOYS & GAMES — EDUCATIONAL TOYS

  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-WOOD-SPELLING",
    name: "Wooden Spelling Game",
    slug: "wooden-spelling-game",
    description:
      "Hands-on wooden spelling game designed to help children recognize letters, form words and practise early literacy.",
    price: 6000,
    imageUrl: "/images/products/wooden-spelling-game.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦6,000.",
  },
  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-BEAD-COUNTING",
    name: "Bead Matching and Number Counting Set",
    slug: "bead-matching-number-counting-set",
    description:
      "Educational counting set with colourful beads, wooden numbers and sorting cups for early mathematics and fine motor practice.",
    price: 12500,
    imageUrl: "/images/products/bead-matching-number-counting-set.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦12,500.",
  },
  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-WOOD-TANGRAM",
    name: "Wooden Tangram Puzzle Set",
    slug: "wooden-tangram-puzzle-set",
    description:
      "Wooden geometric tangram puzzle with colourful shapes and challenge cards for spatial reasoning and problem-solving.",
    price: 5800,
    imageUrl: "/images/products/wooden-tangram-puzzle.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦5,800.",
  },
  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-MATH-TRACING",
    name: "High-Five Math and Number Tracing Board",
    slug: "high-five-math-number-tracing-board",
    description:
      "Interactive early-learning activity set combining a counting board and wooden number tracing board for basic mathematics and handwriting practice.",
    price: 12000,
    imageUrl: "/images/products/high-five-math-number-tracing-board.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦12,000.",
  },

  // TOYS & GAMES — PUZZLES AND FAMILY GAMES

  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-TRA-JENGA-48",
    name: "Jenga Wooden Block Game — 48 Pieces",
    slug: "jenga-wooden-block-game-48-pieces",
    description:
      "48-piece wooden stacking and balance game for family entertainment and group play.",
    price: 9000,
    imageUrl: "/images/products/jenga-wooden-block-game.webp",
    referencePriceNote:
      "TradeLink Nigeria listing: ₦9,000. Confirm brand authenticity before using the Jenga trademark in the final listing.",
  },
  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-JUM-CHESS-TRAVEL",
    name: "Portable Folding Chess Set",
    slug: "portable-folding-chess-set",
    description:
      "Compact 20 x 20cm folding chess board with playing pieces for travel, family entertainment and strategy practice.",
    price: 5990,
    imageUrl: "/images/products/portable-folding-chess-set.webp",
    referencePriceNote:
      "Jumia Nigeria listing: ₦5,990.",
  },

  // TOYS & GAMES — BABY AND TODDLER DEVELOPMENT

  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-SENSORY-BLOCKS-10IN1",
    name: "10-in-1 Soft Sensory Stacking Blocks",
    slug: "10-in-1-soft-sensory-stacking-blocks",
    description:
      "Soft sensory stacking block set featuring numbers, animals, shapes and textured surfaces for interactive early learning.",
    price: 9000,
    imageUrl: "/images/products/10-in-1-soft-sensory-blocks.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦9,000.",
  },
  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-SENSORY-BALLS-6PC",
    name: "6-Piece Sensory Soft Baby Balls",
    slug: "6-piece-sensory-soft-baby-balls",
    description:
      "Six textured soft sensory balls designed for squeezing, rolling and tactile exploration during supervised baby play.",
    price: 6000,
    imageUrl: "/images/products/6-piece-sensory-baby-balls.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦6,000.",
  },
  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-RAINBOW-STACKER",
    name: "7-Color Wooden Rainbow Stacker and Peg Doll Set",
    slug: "7-color-wooden-rainbow-stacker-peg-doll-set",
    description:
      "Seven-colour wooden rainbow stacking set with matching peg dolls for creative play, sorting and spatial exploration.",
    price: 9000,
    imageUrl: "/images/products/wooden-rainbow-stacker.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦9,000.",
  },
  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-BUSSY-SCHOOL-BUS",
    name: "7-in-1 Wooden Montessori Busy School Bus",
    slug: "7-in-1-wooden-montessori-busy-school-bus",
    description:
      "Multifunctional wooden educational bus featuring magnetic fishing, number and shape matching and colour-based stacking activities.",
    price: 14000,
    imageUrl: "/images/products/7-in-1-wooden-busy-school-bus.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦14,000.",
  },
  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-EGG-MATCHING-12PC",
    name: "12-Piece Egg Matching Toy",
    slug: "12-piece-egg-matching-toy",
    description:
      "Twelve-piece matching egg toy designed for colour recognition, shape matching and hands-on toddler learning.",
    price: 8500,
    imageUrl: "/images/products/12-piece-egg-matching-toy.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦8,500.",
  },
  {
    categorySlug: "toys-games",
    sku: "EXE-TOY-LEA-MAGNETIC-SHAPES-16PC",
    name: "16-Piece Magnetic Wooden Shapes Board",
    slug: "16-piece-magnetic-wooden-shapes-board",
    description:
      "Sixteen-piece wooden magnetic shapes activity board for learning colours, geometric shapes and basic problem-solving.",
    price: 9500,
    imageUrl: "/images/products/16-piece-magnetic-wooden-shapes-board.webp",
    referencePriceNote:
      "Learniverse Nigeria listing: ₦9,500.",
  },

  // GROCERIES & HOUSEHOLD — CLEANING ESSENTIALS

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-MF-DISH-LIQUID-1L",
    name: "Morning Fresh Dishwashing Liquid 1L",
    slug: "morning-fresh-dishwashing-liquid-1l",
    description:
      "Morning Fresh dishwashing liquid, 1-litre bottle, for cleaning dishes, cookware and kitchen utensils.",
    price: 3930,
    imageUrl: "/images/products/morning-fresh-dishwashing-liquid-1l.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦3,930.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-HYPO-BLEACH-1L",
    name: "Hypo Super Bleach 1L",
    slug: "hypo-super-bleach-1l",
    description:
      "Hypo Super Bleach, 1-litre bottle, for household cleaning and laundry whitening. Follow label dilution and safety instructions.",
    price: 3585,
    imageUrl: "/images/products/hypo-super-bleach-1l.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦3,585.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-HARPIC-GEL-725",
    name: "Harpic Toilet Cleaning Gel 725ml",
    slug: "harpic-toilet-cleaning-gel-725ml",
    description:
      "Harpic toilet cleaning gel, 725ml bottle, for cleaning toilet bowls and removing bathroom stains.",
    price: 5990,
    imageUrl: "/images/products/harpic-toilet-cleaning-gel-725ml.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦5,990.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-MAMA-LEMON-DISH-11",
    name: "Mama Lemon Dishwashing Liquid 1.1L",
    slug: "mama-lemon-dishwashing-liquid-1-1l",
    description:
      "Mama Lemon liquid dishwashing detergent, 1.1-litre bottle, for everyday kitchen cleaning.",
    price: 2985,
    imageUrl: "/images/products/mama-lemon-dishwashing-liquid-1-1l.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦2,985.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-VIVA-PLUS-DISH-1L",
    name: "Viva Plus Ultra Strength Dishwashing Liquid 1L",
    slug: "viva-plus-ultra-strength-dishwashing-liquid-1l",
    description:
      "Viva Plus Ultra Strength Zesty Lemon dishwashing liquid, 1-litre bottle.",
    price: 3135,
    imageUrl: "/images/products/viva-plus-dishwashing-liquid-1l.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦3,135.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-LIMPO-GLASS-CLEANER-500",
    name: "Limpo Clean Glass Cleaner 500ml",
    slug: "limpo-clean-glass-cleaner-500ml",
    description:
      "Limpo Clean glass cleaner, 500ml bottle, for cleaning glass surfaces, mirrors and windows.",
    price: 1830,
    imageUrl: "/images/products/limpo-clean-glass-cleaner-500ml.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,830.",
  },

  // GROCERIES & HOUSEHOLD — PANTRY STAPLES

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-AJAME-RICE-10KG",
    name: "Ajame Rice World Nigerian Rice 10kg",
    slug: "ajame-rice-world-nigerian-rice-10kg",
    description:
      "Ajame Rice World Nigerian rice, 10kg pack, for everyday family meals.",
    price: 18500,
    imageUrl: "/images/products/ajame-nigerian-rice-10kg.webp",
    referencePriceNote:
      "NduToYou listing: ₦18,500 for 10kg.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-GOLDEN-PENNY-SOYA-OIL-1L",
    name: "Golden Penny Pure Soya Oil 1L",
    slug: "golden-penny-pure-soya-oil-1l",
    description:
      "Golden Penny pure soya cooking oil, 1-litre pack, for everyday cooking and food preparation.",
    price: 6000,
    imageUrl: "/images/products/golden-penny-soya-oil-1l.webp",
    referencePriceNote:
      "NduToYou listing: ₦6,000 for 1 litre.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-DANGOTE-MACARONI-500G",
    name: "Dangote Macaroni 500g",
    slug: "dangote-macaroni-500g",
    description:
      "Dangote macaroni pasta, 500g pack, suitable for pasta meals and everyday cooking.",
    price: 1100,
    imageUrl: "/images/products/dangote-macaroni-500g.webp",
    referencePriceNote:
      "NduToYou listing: ₦1,100 for 500g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-DUCROS-THYME-10G",
    name: "Ducros Thyme 10g",
    slug: "ducros-thyme-10g",
    description:
      "Ducros dried thyme seasoning, 10g sachet, for soups, stews and other meals.",
    price: 800,
    imageUrl: "/images/products/ducros-thyme-10g.webp",
    referencePriceNote:
      "NduToYou listing: ₦800 for 10g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-BOURNVITA-REFILL-450G",
    name: "Cadbury Bournvita Refill 450g",
    slug: "cadbury-bournvita-refill-450g",
    description:
      "Cadbury Bournvita malted chocolate beverage powder, 450g refill pack.",
    price: 9900,
    imageUrl: "/images/products/bournvita-refill-450g.webp",
    referencePriceNote:
      "NduToYou listing: ₦9,900 for 450g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-CHECKERS-CUSTARD-2KG",
    name: "Checkers Vanilla Flavoured Custard 2kg",
    slug: "checkers-vanilla-custard-2kg",
    description:
      "Checkers vanilla-flavoured custard powder, 2kg pack, for preparing breakfast and dessert.",
    price: 10250,
    imageUrl: "/images/products/checkers-vanilla-custard-2kg.webp",
    referencePriceNote:
      "NduToYou listing: ₦10,250 for 2kg.",
  },

  // GROCERIES & HOUSEHOLD — HOUSEHOLD ESSENTIALS

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-AIRWICK-DRUMMER-X4",
    name: "Air Wick Drummer Air Freshener 45g x 4",
    slug: "air-wick-drummer-air-freshener-45g-x4",
    description:
      "Air Wick Drummer air freshener assorted fragrances, pack of four 45g units, for freshening indoor spaces.",
    price: 5400,
    imageUrl: "/images/products/air-wick-drummer-air-freshener-45g-x4.webp",
    referencePriceNote:
      "NenaGroceries listing: ₦5,400 for a pack of four.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-ARIEL-AUTO-400G",
    name: "Ariel Auto Washing Powder 400g",
    slug: "ariel-auto-washing-powder-400g",
    description:
      "Ariel automatic washing powder, 400g pack, for laundry cleaning.",
    price: 1500,
    imageUrl: "/images/products/ariel-auto-washing-powder-400g.webp",
    referencePriceNote:
      "NenaGroceries listing: ₦1,500 for 400g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-ARIEL-ORIGINAL-800G",
    name: "Ariel Original Perfume Detergent Powder 800g",
    slug: "ariel-original-perfume-detergent-powder-800g",
    description:
      "Ariel Original Perfume detergent powder, 800g pack, for washing clothes and everyday laundry.",
    price: 3650,
    imageUrl: "/images/products/product-placeholder.svg",
    referencePriceNote:
      "NenaGroceries listing: ₦3,650 for 800g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-BOULOS-ROSEBELLE-TISSUE-X2",
    name: "Boulos Rose Belle Toilet Tissue 2 Ply x 2",
    slug: "boulos-rose-belle-toilet-tissue-2-ply-x2",
    description:
      "Boulos Rose Belle two-ply toilet tissue, pack of two rolls.",
    price: 1200,
    imageUrl: "/images/products/boulos-rose-belle-toilet-tissue-x2.webp",
    referencePriceNote:
      "NenaGroceries listing: ₦1,200 for two rolls.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-SPONGE-SCOURERS-X10",
    name: "Household Sponge Scourers Pack of 10",
    slug: "household-sponge-scourers-pack-of-10",
    description:
      "Pack of ten household sponge scourers for washing dishes, pots and kitchen utensils.",
    price: 1300,
    imageUrl: "/images/products/household-sponge-scourers-x10.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,300 for a pack of ten.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-HOUSEHOLD-MOP",
    name: "Household Floor Cleaning Mop",
    slug: "household-floor-cleaning-mop",
    description:
      "General-purpose household mop for cleaning tiled floors and other suitable hard surfaces.",
    price: 2500,
    imageUrl: "/images/products/household-floor-cleaning-mop.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦2,500.",
  },

  // GROCERIES & HOUSEHOLD — BREAKFAST CEREALS

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-QUAKER-OATS-385G",
    name: "Quaker White Oats Sachet 385g",
    slug: "quaker-white-oats-sachet-385g",
    description:
      "Quaker White Oats, 385g sachet, for preparing oatmeal and breakfast meals.",
    price: 3250,
    imageUrl: "/images/products/quaker-white-oats-385g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦3,250 for 385g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-GOLDEN-MORN-800G",
    name: "Nestlé Golden Morn Maize and Soya 800g",
    slug: "nestle-golden-morn-maize-soya-800g",
    description:
      "Nestlé Golden Morn maize and soya cereal, 800g pack, for breakfast.",
    price: 5180,
    imageUrl: "/images/products/golden-morn-maize-soya-800g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦5,180 for 800g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-WEETABIX-24",
    name: "Weetabix Original Cereal x24",
    slug: "weetabix-original-cereal-24",
    description:
      "Weetabix original wheat breakfast cereal, pack containing 24 biscuits.",
    price: 11450,
    imageUrl: "/images/products/weetabix-original-cereal-24.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦11,450 for 24 biscuits.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-NASCO-CORN-FLAKES-350G",
    name: "Nasco Original Corn Flakes 350g",
    slug: "nasco-original-corn-flakes-350g",
    description:
      "Nasco Original Corn Flakes breakfast cereal, 350g pack.",
    price: 3095,
    imageUrl: "/images/products/nasco-original-corn-flakes-350g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦3,095 for 350g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-KELLOGGS-CORN-FLAKES-450G",
    name: "Kellogg's Corn Flakes 450g",
    slug: "kelloggs-corn-flakes-450g",
    description:
      "Kellogg's Corn Flakes breakfast cereal, 450g imported UK pack.",
    price: 9350,
    imageUrl: "/images/products/kelloggs-corn-flakes-450g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦9,350 for the 450g UK pack.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-CROWNFIELD-GRANOLA-RAISIN-1KG",
    name: "Crownfield Raisin and Almond Granola 1kg",
    slug: "crownfield-raisin-almond-granola-1kg",
    description:
      "Crownfield granola with raisins and almonds, 1kg pack, for breakfast and snacks.",
    price: 13080,
    imageUrl: "/images/products/crownfield-raisin-almond-granola-1kg.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦13,080 for 1kg.",
  },

  // GROCERIES & HOUSEHOLD — CANNED FOODS

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-HEINZ-BAKED-BEANS-200G",
    name: "Heinz Baked Beans 200g",
    slug: "heinz-baked-beans-200g",
    description:
      "Heinz baked beans in tomato sauce, 200g can, for breakfast and everyday meals.",
    price: 1115,
    imageUrl: "/images/products/heinz-baked-beans-200g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,115 for 200g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-LASER-BAKED-BEANS-420G",
    name: "Laser Baked Beans in Tomato Sauce 420g",
    slug: "laser-baked-beans-tomato-sauce-420g",
    description:
      "Laser baked beans in tomato sauce, 420g can.",
    price: 2460,
    imageUrl: "/images/products/laser-baked-beans-420g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦2,460 for 420g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-FITSUN-BAKED-BEANS-440G",
    name: "Fitsun Baked Beans in Tomato Sauce 440g",
    slug: "fitsun-baked-beans-tomato-sauce-440g",
    description:
      "Fitsun baked beans in tomato sauce, 440g can, for convenient meal preparation.",
    price: 1480,
    imageUrl: "/images/products/fitsun-baked-beans-440g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,480 for 440g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-GEISHA-MACKEREL-155G",
    name: "Geisha Mackerel in Tomato Sauce 155g",
    slug: "geisha-mackerel-tomato-sauce-155g",
    description:
      "Geisha canned mackerel in tomato sauce, 155g can, for rice, pasta and other meals.",
    price: 1350,
    imageUrl: "/images/products/geisha-mackerel-tomato-sauce-155g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,350 for 155g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-TITUS-SARDINES-125G",
    name: "Titus Sardines 125g",
    slug: "titus-sardines-125g",
    description:
      "Titus canned sardines, 125g tin, suitable for sandwiches, snacks and meal preparation.",
    price: 2185,
    imageUrl: "/images/products/titus-sardines-125g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦2,185 for 125g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-ESTUS-SARDINES-125G",
    name: "Estus Sardines 125g",
    slug: "estus-sardines-125g",
    description:
      "Estus canned sardines, 125g tin, for everyday meals and snacks.",
    price: 1585,
    imageUrl: "/images/products/estus-sardines-125g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,585 for 125g.",
  },

  // GROCERIES & HOUSEHOLD — EVERYDAY PROVISIONS

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-MR-CHEF-SALT-1KG",
    name: "Mr Chef Table Salt 1kg",
    slug: "mr-chef-table-salt-1kg",
    description:
      "Mr Chef refined table salt, 1kg pack, for everyday cooking and seasoning.",
    price: 600,
    imageUrl: "/images/products/mr-chef-table-salt-1kg.webp",
    referencePriceNote:
      "OjaOba listing: ₦600 for 1kg.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-INDOMIE-ONION-CHICKEN-70G",
    name: "Indomie Onion Chicken Instant Noodles 70g",
    slug: "indomie-onion-chicken-instant-noodles-70g",
    description:
      "Indomie Onion Chicken flavour instant noodles, 70g single pack.",
    price: 320,
    imageUrl: "/images/products/indomie-onion-chicken-noodles-70g.webp",
    referencePriceNote:
      "OjaOba listing: ₦320 for one 70g pack.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-CROWN-SPAGHETTI-500G",
    name: "Crown Premium Spaghetti 500g",
    slug: "crown-premium-spaghetti-500g",
    description:
      "Crown Premium dried spaghetti, 500g pack, for everyday pasta meals.",
    price: 1150,
    imageUrl: "/images/products/crown-premium-spaghetti-500g.webp",
    referencePriceNote:
      "OjaOba listing: ₦1,150 for 500g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-PEAK-MILK-SACHET-14G",
    name: "Peak Full Cream Instant Milk Powder 14g",
    slug: "peak-full-cream-instant-milk-powder-14g",
    description:
      "Peak full cream instant milk powder, 14g single sachet.",
    price: 250,
    imageUrl: "/images/products/peak-full-cream-milk-powder-14g.webp",
    referencePriceNote:
      "OjaOba listing: ₦250 per 14g sachet.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-THREE-CROWNS-MILK-320G",
    name: "Three Crowns Instant Filled Milk Powder 320g",
    slug: "three-crowns-instant-filled-milk-powder-320g",
    description:
      "Three Crowns instant filled milk powder, 320g pack, for tea, beverages and breakfast.",
    price: 3400,
    imageUrl: "/images/products/three-crowns-milk-powder-320g.webp",
    referencePriceNote:
      "OjaOba listing: ₦3,400 for 320g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-NESTLE-MILO-REFILL-400G",
    name: "Nestlé Milo Refill 400g",
    slug: "nestle-milo-refill-400g",
    description:
      "Nestlé Milo malt chocolate beverage powder, 400g refill pack.",
    price: 4000,
    imageUrl: "/images/products/nestle-milo-refill-400g.webp",
    referencePriceNote:
      "OjaOba listing: ₦4,000 for 400g.",
  },

  // GROCERIES & HOUSEHOLD — COOKING ESSENTIALS

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-DE-RICA-TOMATO-70G-X10",
    name: "De Rica Tomato Paste Sachet 70g x 10",
    slug: "de-rica-tomato-paste-sachet-70g-x10",
    description:
      "De Rica tomato paste, pack of ten 70g sachets, for stews, sauces and jollof rice.",
    price: 2050,
    imageUrl: "/images/products/de-rica-tomato-paste-70g-x10.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦2,050 for 10 sachets.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-TASTY-TOM-TOMATO-210G",
    name: "Tasty Tom Tomato Mix 210g",
    slug: "tasty-tom-tomato-mix-210g",
    description:
      "Tasty Tom tomato mix, 210g pack, for preparing stews, sauces and other meals.",
    price: 645,
    imageUrl: "/images/products/tasty-tom-tomato-mix-210g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦645 for 210g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-GINO-PARTY-JOLLOF-60G",
    name: "Gino Party Jollof Tomato Seasoning Mix 60g",
    slug: "gino-party-jollof-tomato-seasoning-mix-60g",
    description:
      "Gino Party Jollof tomato seasoning mix, 60g pack, for adding tomato flavour to jollof rice and other dishes.",
    price: 245,
    imageUrl: "/images/products/gino-party-jollof-seasoning-60g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦245 for 60g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-KINGS-VEGETABLE-OIL-1L",
    name: "King's Vegetable Oil 1L",
    slug: "kings-vegetable-oil-1l",
    description:
      "King's refined vegetable cooking oil, 1-litre bottle, for frying and everyday cooking.",
    price: 5250,
    imageUrl: "/images/products/kings-vegetable-oil-1l.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦5,250 for 1 litre.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-PALM-OIL-15L",
    name: "Palm Oil 1.5L",
    slug: "palm-oil-1-5l",
    description:
      "Red palm cooking oil, 1.5-litre pack, for traditional soups, stews and Nigerian dishes.",
    price: 3950,
    imageUrl: "/images/products/red-palm-oil-1-5l.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦3,950 for 1.5 litres.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-MAGGI-STAR-DOUBLE-8G-X52",
    name: "Maggi Star Double Seasoning Cubes 8g x 52",
    slug: "maggi-star-double-seasoning-cubes-8g-x52",
    description:
      "Maggi Star Double seasoning cubes, pack of 52 individually wrapped 8g cubes, for soups, stews and everyday meals.",
    price: 2450,
    imageUrl: "/images/products/maggi-star-double-cubes-8g-x52.webp",
    referencePriceNote:
      "CHO Food Warehouse listing: ₦2,450 for 52 cubes.",
  },

  // GROCERIES & HOUSEHOLD — PERSONAL CARE

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-COLGATE-MAX-CAVITY-140G",
    name: "Colgate Maximum Cavity Protection Toothpaste 140g",
    slug: "colgate-maximum-cavity-protection-toothpaste-140g",
    description:
      "Colgate Maximum Cavity Protection fluoride toothpaste with calcium, 140g tube.",
    price: 1670,
    imageUrl: "/images/products/colgate-maximum-cavity-protection-140g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,670 for 140g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-PEPSODENT-CAVITY-FIGHTER-140G",
    name: "Pepsodent Cavity Fighter Toothpaste 140g",
    slug: "pepsodent-cavity-fighter-toothpaste-140g",
    description:
      "Pepsodent Cavity Fighter fluoride toothpaste, 140g tube, for everyday oral hygiene.",
    price: 1375,
    imageUrl: "/images/products/pepsodent-cavity-fighter-140g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,375 for 140g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-CLOSEUP-TRIPLE-FRESH-130G",
    name: "Close-Up Triple Fresh Formula Toothpaste 130g",
    slug: "close-up-triple-fresh-formula-toothpaste-130g",
    description:
      "Close-Up Triple Fresh Formula toothpaste, 130g tube, for everyday brushing.",
    price: 1370,
    imageUrl: "/images/products/close-up-triple-fresh-toothpaste-130g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,370 for 130g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-DABUR-HERBAL-MINT-LEMON-140G",
    name: "Dabur Herbal Mint and Lemon Toothpaste 140g",
    slug: "dabur-herbal-mint-lemon-toothpaste-140g",
    description:
      "Dabur Herbal Mint and Lemon Fresh Gel toothpaste, 140g tube.",
    price: 1200,
    imageUrl: "/images/products/dabur-herbal-mint-lemon-toothpaste-140g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦1,200 for 140g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-COLGATE-CLASSIC-DEEP-CLEAN-BRUSH",
    name: "Colgate Classic Deep Clean Medium Toothbrush",
    slug: "colgate-classic-deep-clean-medium-toothbrush",
    description:
      "Colgate Classic Deep Clean manual toothbrush with medium bristles.",
    price: 690,
    imageUrl: "/images/products/colgate-classic-deep-clean-toothbrush.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦690 per toothbrush.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-ORALB-EXTRA-FRESH-140G",
    name: "Oral-B Extra Fresh Toothpaste 140g",
    slug: "oral-b-extra-fresh-toothpaste-140g",
    description:
      "Oral-B Extra Fresh toothpaste, 140g tube, for everyday oral care.",
    price: 2650,
    imageUrl: "/images/products/oral-b-extra-fresh-toothpaste-140g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦2,650 for 140g.",
  },

  // GROCERIES & HOUSEHOLD — BATH AND BODY CARE

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-DOVE-BEAUTY-BAR-100G-X4",
    name: "Dove Beauty Cream Bar 100g x 4",
    slug: "dove-beauty-cream-bar-100g-x4",
    description:
      "Dove Beauty Cream Bar, pack of four 100g bars, for everyday bathing and skincare.",
    price: 5450,
    imageUrl: "/images/products/dove-beauty-cream-bar-100g-x4.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦5,450 for four 100g bars.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-DOVE-DEODORANT-ORIGINAL-250ML",
    name: "Dove Original Anti-Perspirant Deodorant Spray 250ml",
    slug: "dove-original-antiperspirant-deodorant-spray-250ml",
    description:
      "Dove Original anti-perspirant deodorant spray, 250ml can.",
    price: 5575,
    imageUrl: "/images/products/dove-original-deodorant-spray-250ml.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦5,575 for 250ml.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-DETTOL-ORIGINAL-SOAP-160G",
    name: "Dettol Anti-Bacterial Soap Original 160g",
    slug: "dettol-antibacterial-soap-original-160g",
    description:
      "Dettol Original anti-bacterial bathing soap, 160g bar.",
    price: 2355,
    imageUrl: "/images/products/dettol-original-antibacterial-soap-160g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦2,355 for 160g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-DUDU-OSUN-BLACK-SOAP-150G",
    name: "Dudu Osun African Black Soap 150g",
    slug: "dudu-osun-african-black-soap-150g",
    description:
      "Dudu Osun traditional African black soap, 150g bar.",
    price: 990,
    imageUrl: "/images/products/dudu-osun-black-soap-150g.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦990 for 150g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-VASELINE-PETROLEUM-JELLY-450ML",
    name: "Vaseline Blue Seal Original Petroleum Jelly 450ml",
    slug: "vaseline-blue-seal-original-petroleum-jelly-450ml",
    description:
      "Vaseline Blue Seal Original petroleum jelly, 450ml container, for everyday skin moisturising.",
    price: 4000,
    imageUrl: "/images/products/vaseline-blue-seal-petroleum-jelly-450ml.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦4,000 for 450ml.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-NIVEA-RADIANT-BEAUTY-LOTION-400ML",
    name: "Nivea Radiant & Beauty Advanced Care Body Lotion 400ml",
    slug: "nivea-radiant-beauty-advanced-care-body-lotion-400ml",
    description:
      "Nivea Radiant & Beauty Advanced Care body lotion, 400ml bottle.",
    price: 6330,
    imageUrl: "/images/products/nivea-radiant-beauty-body-lotion-400ml.webp",
    referencePriceNote:
      "Supermart.ng listing: ₦6,330 for 400ml.",
  },

  // GROCERIES & HOUSEHOLD — BEVERAGES AND PANTRY ESSENTIALS

  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-HOLLANDIA-SLIM-50G",
    name: "Hollandia Slim Milk Drink 50g",
    slug: "hollandia-slim-milk-drink-50g",
    description:
      "Hollandia Slim milk drink, 50g pack, for convenient everyday refreshment.",
    price: 100,
    imageUrl: "/images/products/hollandia-slim-milk-drink-50g.webp",
    referencePriceNote:
      "Menipraise Supermart listing: ₦100 for 50g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-RICHLANCE-DATE-COFFEE-200G",
    name: "Richlance Date Seed Coffee 200g",
    slug: "richlance-date-seed-coffee-200g",
    description:
      "Richlance date seed coffee, 200g pack, for preparing a warm beverage.",
    price: 9500,
    imageUrl: "/images/products/richlance-date-seed-coffee-200g.webp",
    referencePriceNote:
      "Menipraise Supermart listing: ₦9,500 for 200g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-DOGANS-CUBES-SUGAR-485G",
    name: "Dogan's Cubes Sugar 485g",
    slug: "dogans-cubes-sugar-485g",
    description:
      "Dogan's cube sugar, 485g pack, for sweetening tea, coffee and other beverages.",
    price: 1650,
    imageUrl: "/images/products/dogans-cubes-sugar-485g.webp",
    referencePriceNote:
      "Menipraise Supermart listing: ₦1,650 for 485g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-TWININGS-CAMOMILE-30G",
    name: "Twinings Pure Camomile Tea 30g",
    slug: "twinings-pure-camomile-tea-30g",
    description:
      "Twinings Pure Camomile tea, 30g pack, for preparing a warm herbal infusion.",
    price: 1400,
    imageUrl: "/images/products/twinings-pure-camomile-tea-30g.webp",
    referencePriceNote:
      "Menipraise Supermart listing: ₦1,400 for 30g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-TWININGS-FRUIT-TEA-40G-X20",
    name: "Twinings Cranberry and Raspberry Fruit Tea 40g x 20",
    slug: "twinings-cranberry-raspberry-fruit-tea-40g-x20",
    description:
      "Twinings cranberry and raspberry flavoured fruit tea, box containing 20 tea bags with a total net weight of 40g.",
    price: 1400,
    imageUrl: "/images/products/twinings-cranberry-raspberry-tea-40g-x20.webp",
    referencePriceNote:
      "Menipraise Supermart listing: ₦1,400 for 20 tea bags.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-TOPCAFE-3IN1-30G",
    name: "Topcafe 3-in-1 Instant Coffee Mix 30g",
    slug: "topcafe-3-in-1-instant-coffee-mix-30g",
    description:
      "Topcafe 3-in-1 instant coffee mix, 30g single sachet.",
    price: 250,
    imageUrl: "/images/products/topcafe-3-in-1-coffee-mix-30g.webp",
    referencePriceNote:
      "Menipraise Supermart listing: ₦250 for 30g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-GOLDEN-PENNY-SUGAR-250G",
    name: "Golden Penny Granulated Sugar 250g",
    slug: "golden-penny-granulated-sugar-250g",
    description:
      "Golden Penny granulated sugar, 250g pack, for everyday cooking and sweetening beverages.",
    price: 600,
    imageUrl: "/images/products/golden-penny-granulated-sugar-250g.webp",
    referencePriceNote:
      "Menipraise Supermart listing: ₦600 for 250g.",
  },
  {
    categorySlug: "groceries-household",
    sku: "EXE-GRO-HOLLANDIA-EVAP-MILK-190G",
    name: "Hollandia Full Cream Evaporated Milk 190g",
    slug: "hollandia-full-cream-evaporated-milk-190g",
    description:
      "Hollandia Full Cream evaporated milk, 190g pack, for tea, coffee and food preparation.",
    price: 800,
    imageUrl: "/images/products/hollandia-full-cream-evaporated-milk-190g.webp",
    referencePriceNote:
      "Menipraise Supermart listing: ₦800 for 190g.",
  },

];
