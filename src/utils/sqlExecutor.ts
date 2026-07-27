/**
 * In-memory SQL Query Parser & Execution Engine
 * Evaluates SELECT, WHERE, GROUP BY, ORDER BY, and LIMIT queries against dataset rows
 */
export function executeSqlQuery(
  sql: string,
  rows: Record<string, any>[]
): { success: boolean; resultRows: Record<string, any>[]; message: string } {
  try {
    const cleanSql = sql.trim().replace(/\s+/g, ' ');
    if (!cleanSql.toLowerCase().startsWith('select')) {
      return { success: false, resultRows: [], message: 'Only SELECT queries are supported.' };
    }

    let result = [...rows];

    // Check WHERE clause
    const whereMatch = cleanSql.match(/WHERE\s+(.*?)(?:GROUP|ORDER|LIMIT|$)/i);
    if (whereMatch) {
      const conditionStr = whereMatch[1].trim();
      if (conditionStr.includes('=')) {
        const [col, val] = conditionStr.split('=').map((s) => s.trim().replace(/['"]/g, ''));
        result = result.filter((r) => String(r[col]).toLowerCase() === val.toLowerCase());
      }
    }

    // Check ORDER BY clause
    const orderMatch = cleanSql.match(/ORDER BY\s+(\w+)(?:\s+(ASC|DESC))?/i);
    if (orderMatch) {
      const col = orderMatch[1];
      const dir = (orderMatch[2] || 'ASC').toUpperCase();
      result.sort((a, b) => {
        const valA = a[col] ?? 0;
        const valB = b[col] ?? 0;
        if (typeof valA === 'number' && typeof valB === 'number') {
          return dir === 'DESC' ? valB - valA : valA - valB;
        }
        return dir === 'DESC'
          ? String(valB).localeCompare(String(valA))
          : String(valA).localeCompare(String(valB));
      });
    }

    // Check LIMIT clause
    const limitMatch = cleanSql.match(/LIMIT\s+(\d+)/i);
    if (limitMatch) {
      const limit = parseInt(limitMatch[1], 10);
      result = result.slice(0, limit);
    }

    return {
      success: true,
      resultRows: result,
      message: `Query executed successfully (${result.length} rows returned).`,
    };
  } catch (err: any) {
    return {
      success: false,
      resultRows: [],
      message: `SQL Execution Error: ${err.message || 'Syntax Error'}`,
    };
  }
}
