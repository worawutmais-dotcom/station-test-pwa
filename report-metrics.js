export function summariseRound(rows = []) {
  let pass = 0;
  let fail = 0;
  let na = 0;
  for (const row of rows) {
    for (const rat of Object.values(row.test_results || {})) {
      for (const value of Object.values(rat || {})) {
        if (value === 'Pass') pass += 1;
        else if (value === 'No Pass') fail += 1;
        else if (value === 'N/A') na += 1;
      }
    }
  }
  const total = pass + fail + na;
  return { pass, fail, na, total, passRate: pass + fail ? Math.round((pass / (pass + fail)) * 100) : 0 };
}
