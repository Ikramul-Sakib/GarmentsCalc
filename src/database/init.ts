import { registry } from '../formulas';
import type { SQLiteDatabase } from 'expo-sqlite';
import catalog from './catalog.json';
import { categories } from './categories';
import { schema } from './schema';

export type Connection = Pick<SQLiteDatabase, 'runAsync' | 'getFirstAsync' | 'getAllAsync' | 'execAsync'>;
const categoryNames = ['সুতা','কাপড়','উৎপাদন','ব্যয়','কাটিং','শিল্প প্রকৌশল','মান নিয়ন্ত্রণ','একক রূপান্তর'];
const names: Record<string,string[]> = {
  Y:['সুতার দৈর্ঘ্য','সুতার ওজন','সুতার কাউন্ট (টেক্স)','এনই থেকে টেক্স','টেক্স থেকে ডেনিয়ার','সুতার ব্যবহার'],
  F:['কাপড়ের জিএসএম','কাপড়ের ওজন','কাপড়ের দৈর্ঘ্য','কাপড়ের ব্যবহার','কাপড়ের সংকোচন','কাপড়ের প্রস্থ রূপান্তর','কাপড়ের অপচয়'],
  P:['দৈনিক উৎপাদন লক্ষ্য','ঘণ্টায় উৎপাদন লক্ষ্য','লাইনের দক্ষতা','উৎপাদন ক্ষমতা','উৎপাদন অর্জন','যন্ত্রের উৎপাদনশীলতা','অবশিষ্ট উৎপাদন'],
  C:['সুতার খরচ','কাপড়ের খরচ','ট্রিমসের খরচ','সিএম খরচ','পোশাকের খরচ','লাভের হার','অর্ডারের মোট খরচ'],
  K:['মার্কারের দক্ষতা','মার্কারের দৈর্ঘ্য','কাটিং অনুপাত','কাটিং পরিমাণ','কাটিং অপচয়'],
  I:['এসএমভি','এসএএম','মূল সময়','প্রয়োজনীয় জনবল','প্রয়োজনীয় যন্ত্র','ট্যাক্ট টাইম','লাইন ভারসাম্যের দক্ষতা'],
  Q:['ডিএইচইউ','ত্রুটিপূর্ণ পণ্যের হার','বাতিলের হার','মান পরীক্ষায় উত্তীর্ণের হার','সংশোধনের হার'],
  U:['মিটার ও গজ','ইঞ্চি ও সেন্টিমিটার','কিলোগ্রাম ও গ্রাম','পাউন্ড ও কিলোগ্রাম','ডজন ও পিস','ফুট ও মিটার'],
};

// Called on the provider connection before any repository can access it.
export async function initialize(db: Connection) {
  await db.execAsync('PRAGMA foreign_keys = ON');
  await db.execAsync('BEGIN IMMEDIATE');
  try {
    const version = await db.getFirstAsync<{user_version:number}>('PRAGMA user_version');
    if (!version || version.user_version > 1) throw new Error('Unsupported database version');
    if (version.user_version === 0) await db.execAsync(schema);
    for (const [index, category] of categories.entries()) {
      await db.runAsync(`INSERT INTO categories(id,name_en,name_bn,icon,sort_order) VALUES(?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET name_en=excluded.name_en,name_bn=excluded.name_bn,
        icon=excluded.icon,sort_order=excluded.sort_order`, category.id,category.name,categoryNames[index],category.icon,index);
    }
    for (const {id,name,note} of catalog) {
      const formula = registry.get(id)!;
      const bn = names[id[0]][Number(id.slice(1))-1];
      await db.runAsync(`INSERT INTO formulas(id,category_id,name_en,name_bn,expression,description_en,
        description_bn,input_schema_json,version,status,reference_note,approval_note) VALUES(?,?,?,?,?,?,?,?,1,?,?,?)
        ON CONFLICT(id) DO UPDATE SET category_id=excluded.category_id,name_en=excluded.name_en,
        name_bn=excluded.name_bn,expression=excluded.expression,description_en=excluded.description_en,
        status=excluded.status,input_schema_json=excluded.input_schema_json,approval_note=excluded.approval_note,
        description_bn=excluded.description_bn,reference_note=excluded.reference_note
        WHERE formulas.version=excluded.version AND formulas.status='draft'`,
        id,id[0],name,bn,note.startsWith('Requires')?'':note,note,bn,JSON.stringify(formula.inputs),formula.status,'GC-07 / '+id,
        formula.status==='approved'?'Project owner allowlist, version 1':' ');
    }
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}
