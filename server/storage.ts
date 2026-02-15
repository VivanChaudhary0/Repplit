import { users, messages, type User, type InsertUser, type Message, type InsertMessage } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getMessages(): Promise<(Message & { sender: User })[]>;
  createMessage(userId: number, message: InsertMessage): Promise<Message & { sender: User }>;
  
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getMessages(): Promise<(Message & { sender: User })[]> {
    return db.query.messages.findMany({
      with: {
        sender: true,
      },
      orderBy: (messages, { asc }) => [asc(messages.createdAt)],
    });
  }

  async createMessage(userId: number, message: InsertMessage): Promise<Message & { sender: User }> {
    const [newMessage] = await db
      .insert(messages)
      .values({
        ...message,
        senderId: userId,
      })
      .returning();

    const sender = await this.getUser(userId);
    if (!sender) throw new Error("User not found");

    return { ...newMessage, sender };
  }
}

export const storage = new DatabaseStorage();
