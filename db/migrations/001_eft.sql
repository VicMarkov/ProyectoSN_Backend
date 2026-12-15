-- Migracion no destructiva para el EFT DSY1104.
-- Se puede aplicar sobre una base existente (local o RDS) sin borrar datos.
-- Uso: npm run db:migrate

ALTER TABLE producto
  ADD COLUMN IF NOT EXISTS destacado BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE pedido
  ADD COLUMN IF NOT EXISTS codigo_seguimiento VARCHAR(30);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_constraint
     WHERE conname = 'pedido_codigo_seguimiento_key'
  ) THEN
    ALTER TABLE pedido
      ADD CONSTRAINT pedido_codigo_seguimiento_key UNIQUE (codigo_seguimiento);
  END IF;
END $$;

UPDATE producto
   SET destacado = TRUE
 WHERE sku IN ('GA004', 'GE001', 'AM002', 'ES003');
