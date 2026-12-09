export const schema = `CREATE TABLE categories (
    id TEXT PRIMARY KEY NOT NULL,
    name_en TEXT NOT NULL, name_bn TEXT NOT NULL,
    icon TEXT NOT NULL, sort_order INTEGER NOT NULL
 );
 CREATE TABLE formulas (
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id),
    name_en TEXT NOT NULL, name_bn TEXT NOT NULL,
    expression TEXT NOT NULL,
    description_en TEXT NOT NULL, description_bn TEXT NOT NULL,
    input_schema_json TEXT NOT NULL,
    version INTEGER NOT NULL CHECK(version > 0),
    status TEXT NOT NULL CHECK(status IN ('draft','approved','retired')),
    reference_note TEXT NOT NULL DEFAULT '',
    approval_note TEXT NOT NULL DEFAULT ''
 );
 CREATE TABLE calculation_history (
    id TEXT PRIMARY KEY NOT NULL,
    formula_id TEXT NOT NULL REFERENCES formulas(id),
    formula_version INTEGER NOT NULL CHECK(formula_version > 0),
    formula_name TEXT NOT NULL, inputs_json TEXT NOT NULL,
    result_json TEXT NOT NULL, expression_snapshot TEXT NOT NULL,
    created_at TEXT NOT NULL
 );
 CREATE TABLE favorites (
    formula_id TEXT PRIMARY KEY NOT NULL REFERENCES formulas(id),
    created_at TEXT NOT NULL
 );
 CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL, value_json TEXT NOT NULL
 );
 CREATE INDEX idx_formula_category ON formulas(category_id);
 CREATE INDEX idx_history_date ON calculation_history(created_at DESC);
 CREATE INDEX idx_history_formula ON calculation_history(formula_id);
 PRAGMA user_version = 1;`;
