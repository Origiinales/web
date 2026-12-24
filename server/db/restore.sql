-- Loads the backup saved in the table `backup` into an empty, migrated database (see README)
DO $$
DECLARE t text;
BEGIN
  TRUNCATE settings;
  FOREACH t IN ARRAY ARRAY['settings', 'categories', 'products', 'product_categories', 'product_images', 'orders', 'order_lines', 'refunds', 'withdrawals', 'unsent_emails'] LOOP
    EXECUTE format('INSERT INTO %1$I SELECT * FROM json_populate_recordset(null::%1$I, (SELECT data -> %1$L FROM backup))', t);
    IF t NOT IN ('settings', 'product_categories') THEN
      EXECUTE format('SELECT setval(pg_get_serial_sequence(%1$L, ''id''), coalesce(max(id), 1), max(id) IS NOT NULL) FROM %1$I', t);
    END IF;
  END LOOP;
END $$;
