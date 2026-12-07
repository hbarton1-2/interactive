import * as duckdb from 'https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.32.0/+esm';

const JSDELIVR_BUNDLES = duckdb.getJsDelivrBundles();

// Select a bundle based on browser checks
const bundle = await duckdb.selectBundle(JSDELIVR_BUNDLES);

const worker_url = URL.createObjectURL(
  new Blob([`importScripts("${bundle.mainWorker}");`], {type: 'text/javascript'})
);

let conn;

export async function init(){
    // Instantiate the asynchronous version of DuckDB-Wasm
    const worker = new Worker(worker_url);
    const logger = new duckdb.ConsoleLogger();
    const db = new duckdb.AsyncDuckDB(logger, worker);
    await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
    URL.revokeObjectURL(worker_url);

    // Fetch parquet
    const url = new URL("../data/filtered_od.parquet", import.meta.url).href;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not load ${url}: ${res.status}`);
    const buf = new Uint8Array(await res.arrayBuffer());
    await db.registerFileBuffer("flows.parquet", buf);

    conn = await db.connect();
    await conn.query(`CREATE VIEW flows AS
                        SELECT o_cz::INTEGER AS o_cz, o_state_name,
                                o_cz_name,
                                d_cz::INTEGER AS d_cz, d_state_name,
                                race, income_quintile,
                                n::DOUBLE AS n,
                                n_tot_o::DOUBLE AS n_tot_o,
                                n_tot_d::DOUBLE AS n_tot_d
                        FROM 'flows.parquet'`);
}

export async function getFlows({mode, cz, races, incomes}) {
    const from = mode === "origin" ? "o_cz" : "d_cz";
    const to = mode === "origin" ? "d_cz" : "o_cz"; 
    const toState = mode == "origin" ? "d_state_name" : "o_state_name";
    const total = mode === "origin" ? "n_tot_o" : "n_tot_d";

    const sql = `
        WITH sel AS (
            SELECT * FROM flows
            WHERE ${from} = ?
            AND race IN (${races.map(() => "?").join(",")})
            AND income_quintile IN (${incomes.map(() => "?").join(",")})
            ),
        denom AS (
            SELECT sum(t) AS d
            FROM (SELECT ANY_VALUE(${total}) AS t FROM sel GROUP BY race, income_quintile)
            )
        SELECT ${to} AS id, 
            ANY_VALUE(${toState}) AS state,
            SUM(n)::DOUBLE AS n,
            SUM(n) / (SELECT d FROM denom) AS prob
        FROM sel 
        GROUP BY ${to}
        ORDER BY prob DESC`;

    const stmt = await conn.prepare(sql);
    const result = await stmt.query(cz, ...races, ...incomes);
    await stmt.close();
    return result.toArray().map(r => r.toJSON());
}

export async function getNodes() {
  const res = await conn.query(`
    SELECT o_cz AS id, ANY_VALUE(o_cz_name) AS cz_name, ANY_VALUE(o_state_name) AS state, SUM(n)::DOUBLE AS pop
    FROM flows GROUP BY o_cz`);
  return res.toArray().map(r => r.toJSON());
}

export async function getLayoutLinks() { 
  const res = await conn.query(`
    SELECT o_cz AS source, d_cz AS target, SUM(n)::DOUBLE AS n
    FROM flows WHERE o_cz <> d_cz
    GROUP BY o_cz, d_cz
    QUALIFY ROW_NUMBER() OVER (PARTITION BY o_cz ORDER BY SUM(n) DESC) <= 5`);
  return res.toArray().map(r => r.toJSON());
}

export async function getStats() {
    const from = mode === "origin" ? "o_cz" : "d_cz";
    const to = mode === "origin" ? "d_cz" : "o_cz"; 
    const toState = mode == "origin" ? "d_state_name" : "o_state_name";
    const total = mode === "origin" ? "n_tot_o" : "n_tot_d";

    const res = await conn.query(`
        WITH sel AS (
            SELECT * FROM flows
            WHERE ${from} = ?
            ),
        denom AS (
            SELECT sum(t) AS d
            FROM (SELECT ANY_VALUE(${total}) AS t FROM sel GROUP BY race, income_quintile)
            )
        SELECT ${to} AS id, 
            ANY_VALUE(${toState}) AS state,
            SUM(n)::DOUBLE AS n,
            SUM(n) / (SELECT d FROM denom) AS prob
        FROM sel 
        GROUP BY ${to}
        ORDER BY prob DESC
        `);
    return res.toArray().map(r => r.toJSON());
}