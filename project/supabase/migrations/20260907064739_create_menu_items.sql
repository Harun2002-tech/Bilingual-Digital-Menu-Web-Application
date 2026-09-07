/*
# Create menu_items table for Ours Cafe Digital Menu

1. New Tables
- `menu_items`
  - `id` (uuid, primary key)
  - `name_en` (text, English name of the menu item)
  - `name_am` (text, Amharic name of the menu item)
  - `description_en` (text, English description)
  - `description_am` (text, Amharic description)
  - `price` (numeric, price in Ethiopian Birr)
  - `category` (text, category key: breakfast, juice, burgers, special, coffee, pasta, salad, dessert)
  - `image_url` (text, URL to the item's photo)
  - `is_special` (boolean, whether the item appears in Today's Specials carousel)
  - `badge_en` (text, optional English badge label e.g. "Chef's Pick")
  - `badge_am` (text, optional Amharic badge label)
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `menu_items`.
- This is a no-auth public menu app: all visitors can read menu items.
- Allow anon + authenticated SELECT (public read).
- No INSERT/UPDATE/DELETE policies — data is managed via migrations only.

3. Seed Data
- Inserts 24 sample menu items across 8 categories with bilingual names, descriptions, prices in ETB, and image URLs.
- Several items are marked is_special = true for the Today's Specials carousel.
*/

CREATE TABLE IF NOT EXISTS menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en text NOT NULL,
  name_am text NOT NULL,
  description_en text NOT NULL,
  description_am text NOT NULL,
  price numeric(10, 2) NOT NULL,
  category text NOT NULL,
  image_url text NOT NULL,
  is_special boolean NOT NULL DEFAULT false,
  badge_en text,
  badge_am text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_menu_items" ON menu_items;
CREATE POLICY "anon_read_menu_items" ON menu_items FOR SELECT
  TO anon, authenticated USING (true);

-- Seed data: Ethiopian cafe menu items
INSERT INTO menu_items (name_en, name_am, description_en, description_am, price, category, image_url, is_special, badge_en, badge_am) VALUES
-- Breakfast
('Full Ethiopian Breakfast', 'ሙሉ የኢትዮጵያ ቁርስ', 'Injera with scrambled eggs, foul, and fresh tomato salad', 'እንጀራ ከተቆላቁለት እንቁላል፣ ፉል እና ትኩስ ቲማቲም ሰላጣ ጋር', 180.00, 'breakfast', 'https://images.pexels.com/photos/17486827/pexels-photo-17486827.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Chef''s Pick', 'የሼፍ ምርጫ'),
('Foul Medames', 'ፉል መዳሜስ', 'Slow-cooked fava beans with olive oil, onion, and green chili', 'ቀስ ብሎ የተበሰለ ፉል ከወይን ዘይት፣ ሽንኩርት እና አስፓርቅ ጋር', 90.00, 'breakfast', 'https://images.pexels.com/photos/33101739/pexels-photo-33101739.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Pancakes with Honey', 'ማር ያለው ፓንኬክ', 'Fluffy pancakes drizzled with natural honey and butter', 'ለስልስ የሆኑ ፓንኬኮች በተፈጥሮ ማር እና ቅባት የተቀቡ', 120.00, 'breakfast', 'https://images.pexels.com/photos/13381101/pexels-photo-13381101.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Breakfast Combo', 'የቁርስ ኮምቦ', 'Pancakes, bacon, banana slices, and a cup of coffee', 'ፓንኬክ፣ ቤከን፣ የሙዝ ቁርጥራጮች እና ኩባያ ቡና', 150.00, 'breakfast', 'https://images.pexels.com/photos/28399551/pexels-photo-28399551.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),

-- Juice
('Fresh Orange Juice', 'ትኩስ የብርቱካን ጁስ', '100% freshly squeezed orange juice, no added sugar', '100% በቅጽበት የተጠመቀ የብርቱካን ጁስ፣ ስኳር አልተጨመረም', 60.00, 'juice', 'https://images.pexels.com/photos/37214597/pexels-photo-37214597.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Fresh', 'ትኩስ'),
('Berry Mix Smoothie', 'የቤሪ ስሙዚ', 'Strawberry and red currant blend with yogurt', 'የእንጉዳይ እና የቀይ ኩራንት መቀላቀል ከግዮግርት ጋር', 80.00, 'juice', 'https://images.pexels.com/photos/2479242/pexels-photo-2479242.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Tropical Fruit Punch', 'የትሮፒካል ፍራፍሬ ፓንች', 'A vibrant mix of seasonal tropical fruits', 'በወቅት የሚገኙ የትሮፒካል ፍራፍሬዎች በዓይነት የተቀላቀለ', 70.00, 'juice', 'https://images.pexels.com/photos/8215113/pexels-photo-8215113.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Citrus Sunrise', 'የሲትረስ ሸንበቆ', 'Fresh citrus blend of orange, lemon, and lime', 'ትኩስ የሲትረስ መቀላቀል የብርቱካን፣ ሎም እና ላሚ', 65.00, 'juice', 'https://images.pexels.com/photos/30841170/pexels-photo-30841170.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),

-- Burgers
('Classic Beef Burger', 'ክላሲክ የበሬ በርገር', 'Juicy beef patty with lettuce, tomato, and cheese', 'ጭማሪ ያለው የበሬ እቃ ከሰላጣ፣ ቲማቲም እና አይብ ጋር', 220.00, 'burgers', 'https://images.pexels.com/photos/23091813/pexels-photo-23091813.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Popular', 'ታዋቂ'),
('Cheeseburger Deluxe', 'ዲሉክስ ቸዝበርገር', 'Cheddar-topped burger with crispy fries on the side', 'ቸዳር የተለበጠ በርገር ከቅርፊያ ፍራይስ ጋር', 250.00, 'burgers', 'https://images.pexels.com/photos/36869509/pexels-photo-36869509.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Crispy Chicken Burger', 'ክሪስፒ ቺኪን በርገር', 'Fried chicken fillet with mayo and pickles', 'የተቆላ የዶሮ ፋይሌ ከማዮኔዝ እና አበቃቆ ጋር', 200.00, 'burgers', 'https://images.pexels.com/photos/4571510/pexels-photo-4571510.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Double Patty Melt', 'ድብል ፓቲ ሜልት', 'Two beef patties with melted cheese and special sauce', 'ሁለት የበሬ ፓቲ ከተቀላቀለ አይብ እና ልዩ መረቅ ጋር', 280.00, 'burgers', 'https://images.pexels.com/photos/4809146/pexels-photo-4809146.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),

-- Coffee
('Cappuccino', 'ካፑቺኖ', 'Rich espresso topped with steamed milk foam', 'ጠንካራ ኤስፕሬሶ ከተፈለ ወተት አረፋ ጋር', 45.00, 'coffee', 'https://images.pexels.com/photos/6747870/pexels-photo-6747870.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Best Seller', 'በጣም ለመሸጥ'),
('Latte Art Special', 'ላቲ አርት ስፔሻል', 'Smooth latte with beautiful heart-shaped foam art', 'ለስልስ ላቲ በቆንጆ የልብ ቅርጽ አረፋ ጋር', 55.00, 'coffee', 'https://images.pexels.com/photos/459489/pexels-photo-459489.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Classic Macchiato', 'ክላሲክ ማኪያቶ', 'Espresso with a dollop of foamed milk', 'ኤስፕሬሶ ከትንሽ የተፈለ ወተት አረፋ ጋር', 40.00, 'coffee', 'https://images.pexels.com/photos/10206600/pexels-photo-10206600.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Frothy Cappuccino', 'አረፋ ካፑቺኖ', 'Creamy cappuccino with intricate latte art', 'ክሬም ያለው ካፑቺኖ በተቀነቀነ ላቲ አርት ጋር', 50.00, 'coffee', 'https://images.pexels.com/photos/4913342/pexels-photo-4913342.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),

-- Pasta
('Spaghetti Carbonara', 'ስፓጌቲ ካርቦናራ', 'Classic Italian pasta with parmesan and crispy bacon', 'ክላሲክ የጣሊያን ፓስታ ከፓርሜዛን እና ቅርፊያ ቤከን ጋር', 190.00, 'pasta', 'https://images.pexels.com/photos/546945/pexels-photo-546945.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Italian', 'ጣሊያን'),
('Creamy Mushroom Pasta', 'ክሬም ያለው የስፒት ፓስታ', 'Pasta in a rich cream sauce with spinach and mushrooms', 'ፓስታ በጠንካራ ክሬም መረቅ ከስፒናች እና ድንበርተሎች ጋር', 175.00, 'pasta', 'https://images.pexels.com/photos/5531093/pexels-photo-5531093.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Herb Cream Pasta', 'የአትራክስ ክሬም ፓስታ', 'Creamy pasta tossed with fresh Italian herbs', 'ክሬም ያለው ፓስታ ከትኩስ የጣሊያን አትራክስ ጋር የተቀላቀለ', 165.00, 'pasta', 'https://images.pexels.com/photos/1438672/pexels-photo-1438672.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),

-- Salad
('Grilled Chicken Salad', 'የጠበሰ ዶሮ ሰላጣ', 'Fresh greens topped with grilled chicken on a wooden platter', 'ትኩስ አረንጓዴ በጠበሰ ዶሮ የተሸፈነ በእንጨት ታሸጋ', 160.00, 'salad', 'https://images.pexels.com/photos/842545/pexels-photo-842545.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Healthy', 'ጤናማ'),
('Caprese Salad', 'ካፕሬዘ ሰላጣ', 'Cherry tomatoes, mozzarella, and mixed nuts in a bowl', 'ቼሪ ቲማቲም፣ ሞዛሬላ እና የተቀላቀለ ኦሪቶች በጎድጓዳ', 140.00, 'salad', 'https://images.pexels.com/photos/33323285/pexels-photo-33323285.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),

-- Dessert
('Chocolate Layer Cake', 'ሸክላቤት ኬክ', 'Decadent chocolate cake slice with rich icing', 'ጣፋጭ የሸክላቤት ኬክ ቁርጥ በባሪካ አይሲንግ ጋር', 85.00, 'dessert', 'https://images.pexels.com/photos/28402363/pexels-photo-28402363.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Sweet', 'ጣፋጭ'),
('Strawberry Chocolate Cake', 'እንጉዳይ ሸክላቤት ኬክ', 'Chocolate cake with fresh strawberries and chocolate rounds', 'ሸክላቤት ኬክ ከትኩስ እንጉዳዮች እና ሸክላቤት ክበቦች ጋር', 95.00, 'dessert', 'https://images.pexels.com/photos/12927134/pexels-photo-12927134.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL),
('Berry Filled Cake', 'ቤሪ ያለው ኬክ', 'Rich chocolate cake layered with delightful berry filling', 'ጠንካራ ሸክላቤት ኬክ በጣፋጭ የቤሪ ሞሎ የተሞላ', 100.00, 'dessert', 'https://images.pexels.com/photos/20807281/pexels-photo-20807281.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL)
ON CONFLICT DO NOTHING;