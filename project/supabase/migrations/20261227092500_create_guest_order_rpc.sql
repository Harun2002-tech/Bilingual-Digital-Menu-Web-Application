/*
# Add safe guest order creation RPC

Allows the WhatsApp order flow to create an order and receive its generated id
without needing SELECT access on `orders`. The function only accepts menu item
ids and quantities, then reads names, prices, and availability from
`menu_items` to build `items_json` and compute `total_price` server-side.
It always forces status = 'pending'.

Step 4 must revoke direct anon/authenticated INSERT on `orders` so this RPC
cannot be bypassed.
*/

CREATE OR REPLACE FUNCTION public.create_guest_order(
  p_customer_name text,
  p_table_number text,
  p_items jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_name text := left(coalesce(nullif(btrim(p_customer_name), ''), 'Guest'), 100);
  v_table text := nullif(btrim(p_table_number), '');
  v_entry jsonb;
  v_item_id_text text;
  v_item_id uuid;
  v_quantity integer;
  v_quantity_text text;
  v_idx integer;
  v_item_ids uuid[] := ARRAY[]::uuid[];
  v_quantities integer[] := ARRAY[]::integer[];
  v_items_json jsonb := '[]'::jsonb;
  v_total numeric := 0;
  v_menu public.menu_items%ROWTYPE;
BEGIN
  IF v_table IS NOT NULL AND v_table !~ '^[A-Za-z0-9 _.-]{1,20}$' THEN
    RAISE EXCEPTION 'Invalid table number' USING ERRCODE = '22023';
  END IF;

  IF p_items IS NULL
    OR jsonb_typeof(p_items) <> 'array'
    OR jsonb_array_length(p_items) = 0
    OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Invalid order items' USING ERRCODE = '22023';
  END IF;

  FOR v_entry IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    IF jsonb_typeof(v_entry) <> 'object' THEN
      RAISE EXCEPTION 'Invalid order item' USING ERRCODE = '22023';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM jsonb_object_keys(v_entry) AS k
      WHERE k NOT IN ('id', 'quantity')
    ) THEN
      RAISE EXCEPTION 'Invalid order item' USING ERRCODE = '22023';
    END IF;

    v_item_id_text := v_entry->>'id';
    IF v_item_id_text IS NULL
      OR v_item_id_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      RAISE EXCEPTION 'Invalid order item' USING ERRCODE = '22023';
    END IF;

    v_quantity_text := v_entry->>'quantity';
    IF jsonb_typeof(v_entry->'quantity') IS DISTINCT FROM 'number'
      OR v_quantity_text IS NULL
      OR v_quantity_text !~ '^[0-9]{1,2}$' THEN
      RAISE EXCEPTION 'Invalid item quantity' USING ERRCODE = '22023';
    END IF;

    v_quantity := v_quantity_text::integer;
    IF v_quantity < 1 OR v_quantity > 50 THEN
      RAISE EXCEPTION 'Invalid item quantity' USING ERRCODE = '22023';
    END IF;

    v_item_id := v_item_id_text::uuid;
    v_idx := array_position(v_item_ids, v_item_id);
    IF v_idx IS NULL THEN
      v_item_ids := array_append(v_item_ids, v_item_id);
      v_quantities := array_append(v_quantities, v_quantity);
    ELSE
      v_quantities[v_idx] := v_quantities[v_idx] + v_quantity;
      IF v_quantities[v_idx] > 50 THEN
        RAISE EXCEPTION 'Invalid item quantity' USING ERRCODE = '22023';
      END IF;
    END IF;
  END LOOP;

  FOR v_idx IN 1..array_length(v_item_ids, 1) LOOP
    SELECT * INTO v_menu
    FROM public.menu_items
    WHERE id = v_item_ids[v_idx];

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Unknown menu item' USING ERRCODE = '22023';
    END IF;

    IF v_menu.is_available IS NOT TRUE THEN
      RAISE EXCEPTION 'Menu item is not available' USING ERRCODE = '22023';
    END IF;

    IF v_menu.price IS NULL OR v_menu.price < 0 THEN
      RAISE EXCEPTION 'Invalid menu item price' USING ERRCODE = '22023';
    END IF;

    v_items_json := v_items_json || jsonb_build_array(
      jsonb_build_object(
        'menu_item_id', v_menu.id,
        'name_en', v_menu.name_en,
        'name_am', v_menu.name_am,
        'price', v_menu.price,
        'quantity', v_quantities[v_idx],
        'image_url', v_menu.image_url
      )
    );
    v_total := v_total + (v_menu.price * v_quantities[v_idx]);
  END LOOP;

  v_total := round(v_total, 2);
  IF v_total < 0 OR v_total > 1000000 THEN
    RAISE EXCEPTION 'Invalid order total' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.orders (customer_name, table_number, items_json, total_price, status)
  VALUES (v_name, v_table, v_items_json, v_total, 'pending')
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_guest_order(text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_guest_order(text, text, jsonb) TO anon, authenticated;
