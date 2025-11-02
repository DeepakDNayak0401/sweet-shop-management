import pool from '../db';

export interface Sweet {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
}

export class SweetModel {
  static async create(sweet: Omit<Sweet, 'id'>): Promise<Sweet> {
    const { name, category, price, quantity } = sweet;
    const result = await pool.query(
      'INSERT INTO sweets (name, category, price, quantity) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, category, price, quantity]
    );
    return result.rows[0];
  }

  static async findAll(): Promise<Sweet[]> {
    const result = await pool.query('SELECT * FROM sweets ORDER BY name');
    return result.rows;
  }

  static async findById(id: number): Promise<Sweet | null> {
    const result = await pool.query('SELECT * FROM sweets WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  static async search(query: string, category?: string, minPrice?: number, maxPrice?: number): Promise<Sweet[]> {
    let sql = 'SELECT * FROM sweets WHERE name ILIKE $1';
    const params = [`%${query}%`];
    let paramIndex = 2;

    if (category) {
      sql += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    if (minPrice !== undefined) {
      sql += ` AND price >= $${paramIndex}`;
      params.push(minPrice);
      paramIndex++;
    }

    if (maxPrice !== undefined) {
      sql += ` AND price <= $${paramIndex}`;
      params.push(maxPrice);
    }

    sql += ' ORDER BY name';
    const result = await pool.query(sql, params);
    return result.rows;
  }

  static async update(id: number, updates: Partial<Omit<Sweet, 'id'>>): Promise<Sweet | null> {
    const { name, category, price, quantity } = updates;
    const result = await pool.query(
      'UPDATE sweets SET name = $1, category = $2, price = $3, quantity = $4 WHERE id = $5 RETURNING *',
      [name, category, price, quantity, id]
    );
    return result.rows[0] || null;
  }

  static async delete(id: number): Promise<boolean> {
    const result = await pool.query('DELETE FROM sweets WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  static async purchase(id: number, quantity: number): Promise<Sweet | null> {
    const result = await pool.query(
      'UPDATE sweets SET quantity = quantity - $1 WHERE id = $2 AND quantity >= $1 RETURNING *',
      [quantity, id]
    );
    return result.rows[0] || null;
  }

  static async restock(id: number, quantity: number): Promise<Sweet | null> {
    const result = await pool.query(
      'UPDATE sweets SET quantity = quantity + $1 WHERE id = $2 RETURNING *',
      [quantity, id]
    );
    return result.rows[0] || null;
  }
}