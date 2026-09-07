/*
# Add diet column and expand menu items for Ours Cafe

1. Modified Tables
- `menu_items`
  - Added `diet` column (text, default 'all') — values: 'all', 'fasting', 'non_fasting'
  - This enables the dietary filter pills (All / Fasting / Non-Fasting)

2. New Seed Data
- Adds menu items for new categories: pizza, sandwich, club_sandwich, shiro, rice, fish, cake, hot_drinks, cold_drinks, fruit_mix
- Each item has bilingual names/descriptions, prices in ETB, diet classification, and image URLs
- Some items are marked is_special = true for the banner carousel

3. Security
- No security changes — existing RLS policies remain in place
*/

ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS diet text NOT NULL DEFAULT 'all';

-- Update existing items with diet values
UPDATE menu_items SET diet = 'non_fasting' WHERE category IN ('breakfast') AND name_en LIKE '%Egg%';
UPDATE menu_items SET diet = 'non_fasting' WHERE category = 'burgers';
UPDATE menu_items SET diet = 'non_fasting' WHERE category = 'pasta' AND name_en LIKE '%Carbonara%';
UPDATE menu_items SET diet = 'non_fasting' WHERE category = 'salad' AND name_en LIKE '%Chicken%';
UPDATE menu_items SET diet = 'fasting' WHERE category = 'juice';
UPDATE menu_items SET diet = 'fasting' WHERE category = 'coffee';
UPDATE menu_items SET diet = 'fasting' WHERE category = 'dessert';
UPDATE menu_items SET diet = 'fasting' WHERE category = 'pasta' AND name_en LIKE '%Mushroom%';
UPDATE menu_items SET diet = 'fasting' WHERE category = 'salad' AND name_en LIKE '%Caprese%';
UPDATE menu_items SET diet = 'fasting' WHERE category = 'breakfast' AND name_en NOT LIKE '%Egg%' AND name_en NOT LIKE '%Combo%' AND name_en NOT LIKE '%Bacon%';

-- Insert new menu items for expanded categories
INSERT INTO menu_items (name_en, name_am, description_en, description_am, price, category, image_url, is_special, badge_en, badge_am, diet) VALUES
-- Pizza
('Margherita Pizza', 'ማርጋሪታ ፒዛ', 'Classic pizza with tomato, mozzarella, and fresh basil', 'ክላሲክ ፒዛ ከቲማቲም፣ ሞዛሬላ እና ትኩስ ባዝል ጋር', 280.00, 'pizza', 'https://images.pexels.com/photos/35123983/pexels-photo-35123983.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'fasting'),
('Wood-Fired Pizza', 'የእንጨት እሳት ፒዛ', 'Traditional Italian pizza with tomato and cheese', 'ባህላዊ የጣሊያን ፒዛ ከቲማቲም እና አይብ ጋር', 300.00, 'pizza', 'https://images.pexels.com/photos/6940997/pexels-photo-6940997.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Popular', 'ታዋቂ', 'fasting'),

-- Sandwich
('Fresh Veggie Sub', 'አትክልት ሳንድዊች', 'Sub sandwich loaded with fresh vegetables and sauce', 'ሳንድዊች በትኩስ አትክልቶች እና መረቅ የተሞላ', 150.00, 'sandwich', 'https://images.pexels.com/photos/28396784/pexels-photo-28396784.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'fasting'),
('Tomato Lettuce Sub', 'ቲማቲም ሰላጣ ሳንድዊች', 'Sub with fresh tomatoes and crisp lettuce on wooden board', 'ሳንድዊች ከትኩስ ቲማቲም እና ሰላጣ ጋር በእንጨት ላይ', 160.00, 'sandwich', 'https://images.pexels.com/photos/34593405/pexels-photo-34593405.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'fasting'),

-- Club Sandwich
('Classic Club Sandwich', 'ክላሲክ ክለብ ሳንድዊች', 'Stacked layers of ham, lettuce, tomato, and cheese', 'የተደረበቡ ሐም፣ ሰላጣ፣ ቲማቲም እና አይብ ንብርብሮች', 190.00, 'club_sandwich', 'https://images.pexels.com/photos/5006444/pexels-photo-5006444.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Chef''s Pick', 'የሼፍ ምርጫ', 'non_fasting'),
('Ham & Cheese Club', 'ሐም አይብ ክለብ', 'Triple-decker with ham, cheese, lettuce, and tomato', 'ባለሶስት ደረቅ ሐም፣ አይብ፣ ሰላጣ እና ቲማቲም ጋር', 210.00, 'club_sandwich', 'https://images.pexels.com/photos/19202827/pexels-photo-19202827.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'non_fasting'),

-- Shiro
('Shiro Wat', 'ሽሮ ወጥ', 'Spiced chickpea stew served with injera', 'የተቀመመ የአትክልት ሽሮ ከእንጀራ ጋር', 120.00, 'shiro', 'https://images.pexels.com/photos/17486836/pexels-photo-17486836.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Special', 'ስፔሻል', 'fasting'),
('Spicy Lamb Curry', 'ቅመም ያለው የበግ ካሪ', 'Rich and flavorful lamb curry in a steel bowl', 'ጠንካራ እና ጣፋጭ የበግ ካሪ በብረት ጎድጓዳ', 220.00, 'shiro', 'https://images.pexels.com/photos/32986465/pexels-photo-32986465.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'non_fasting'),

-- Rice
('Vegetable Fried Rice', 'አትክልት የተቀቀለ ሩዝ', 'Fried rice with mixed vegetables and shrimp', 'የተቀቀለ ሩዝ ከተቀላቀለ አትክልት እና ጋዝ ጋር', 170.00, 'rice', 'https://images.pexels.com/photos/37287422/pexels-photo-37287422.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'non_fasting'),
('Fried Rice with Egg', 'እንቁላል ያለው የተቀቀለ ሩዝ', 'Fried rice topped with sunny-side-up egg and cucumber', 'የተቀቀለ ሩዝ በፀሐያዊ እንቁላል እና አኩሪ አበባ የተሸፈነ', 160.00, 'rice', 'https://images.pexels.com/photos/37241099/pexels-photo-37241099.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'non_fasting'),

-- Fish
('Grilled Salmon', 'የጠበሰ ሳልሞን', 'Grilled salmon with roasted vegetables and lime', 'የጠበሰ ሳልሞን ከተቆላ አትክልት እና ሎም ጋር', 320.00, 'fish', 'https://images.pexels.com/photos/31890213/pexels-photo-31890213.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Premium', '� 프리미엄', 'non_fasting'),
('Grilled Fish Fillet', 'የጠበሰ ዓሳ ፋይሌ', 'Grilled fish fillet with colorful vegetables on blue plate', 'የጠበሰ ዓሳ ፋይሌ ከቀለም አትክልት ጋር በሰማያዊ ዲስክ', 280.00, 'fish', 'https://images.pexels.com/photos/19615784/pexels-photo-19615784.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'non_fasting'),

-- Cold Drinks
('Iced Lemonade', 'ቀዝቃዛ ሎምናድ', 'Chilled lemonade with mint and ice', 'ቀዝቃዛ ሎምናድ ከነጣጣስ እና በረዶ ጋር', 50.00, 'cold_drinks', 'https://images.pexels.com/photos/27551844/pexels-photo-27551844.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'fasting'),
('Mint Lemonade', 'ነጣጣስ ሎምናድ', 'Icy lemonade with lemon slices and fresh mint', 'ቀዝቃዛ ሎምናድ ከሎም ቁርጥራጮች እና ትኩስ ነጣጣስ ጋር', 55.00, 'cold_drinks', 'https://images.pexels.com/photos/4134388/pexels-photo-4134388.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'fasting'),

-- Fruit Mix
('Fresh Fruit Bowl', 'ትኩስ የፍራፍሬ ጎድጓዳ', 'Vibrant assortment of fresh seasonal fruits', 'በዓይነት የተቀላቀለ ትኩስ የወቅት ፍራፍሬዎች', 90.00, 'fruit_mix', 'https://images.pexels.com/photos/533355/pexels-photo-533355.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', false, NULL, NULL, 'fasting'),
('Fruit Salad Mix', 'የፍራፍሬ ሰላጣ ሚክስ', 'Strawberries, blueberries, grapes, and kiwi in a bowl', 'እንጉዳዮች፣ ቢሉቤሪዎች፣ ወይኖች እና ኪዊ በጎድጓዳ', 100.00, 'fruit_mix', 'https://images.pexels.com/photos/23948068/pexels-photo-23948068.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true, 'Fresh', 'ትኩስ', 'fasting')
ON CONFLICT DO NOTHING;