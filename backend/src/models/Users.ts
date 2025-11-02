import pool from '../db';

export interface User {
  id: number;
  username: string;
  email: string;
  password: string;
  isAdmin: boolean;
}

export class UserModel {
  static async create(user: Omit<User, 'id'>): Promise<User> {
    const { username, email, password, isAdmin } = user;
    const result = await pool.query(
      'INSERT INTO users (username, email, password, is_admin) VALUES ($1, $2, $3, $4) RETURNING *',
      [username, email, password, isAdmin]
    );
    return result.rows[0];
  }

  static async findByEmail(email: string): Promise<User | null> {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0] || null;
  }

  static async findById(id: number): Promise<User | null> {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0] || null;
  }
}