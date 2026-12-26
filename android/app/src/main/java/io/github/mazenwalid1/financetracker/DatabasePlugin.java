package io.github.mazenwalid1.financetracker;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

/** Keeps the app's data in SQLite. Each write is saved completely or not at all. */
@CapacitorPlugin(name = "Database")
public class DatabasePlugin extends Plugin {

    // Android cannot read a row over about 2 MB, so long values use several rows.
    private static final int PART_LENGTH = 250_000;

    private Helper helper;

    @Override
    public void load() {
        helper = new Helper(getContext());
    }

    @PluginMethod
    public void readAll(PluginCall call) {
        try (
            Cursor cursor = helper
                .getReadableDatabase()
                .query("items", new String[] { "name", "value" }, null, null, null, null, "name, part")
        ) {
            Map<String, StringBuilder> values = new LinkedHashMap<>();
            while (cursor.moveToNext()) {
                String name = cursor.getString(0);
                if (!values.containsKey(name)) values.put(name, new StringBuilder());
                values.get(name).append(cursor.getString(1));
            }
            JSObject items = new JSObject();
            values.forEach((name, value) -> items.put(name, value.toString()));
            JSObject result = new JSObject();
            result.put("items", items);
            call.resolve(result);
        } catch (RuntimeException error) {
            call.reject("Data could not be read.", error);
        }
    }

    /** Saves every item together. A null value deletes the item. */
    @PluginMethod
    public void write(PluginCall call) {
        JSObject items = call.getObject("items");
        if (items == null) {
            call.reject("Nothing to write.");
            return;
        }
        try {
            SQLiteDatabase database = helper.getWritableDatabase();
            database.beginTransaction();
            try {
                for (Iterator<String> names = items.keys(); names.hasNext(); ) {
                    String name = names.next();
                    database.delete("items", "name = ?", new String[] { name });
                    if (!items.isNull(name)) insert(database, name, items.getString(name));
                }
                database.setTransactionSuccessful();
            } finally {
                database.endTransaction();
            }
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Data could not be saved.", error);
        }
    }

    private static void insert(SQLiteDatabase database, String name, String value) {
        int part = 0;
        int start = 0;
        do {
            int end = Math.min(start + PART_LENGTH, value.length());
            // Keep both halves of an emoji in the same row.
            if (end < value.length() && Character.isHighSurrogate(value.charAt(end - 1))) end--;
            ContentValues row = new ContentValues();
            row.put("name", name);
            row.put("part", part++);
            row.put("value", value.substring(start, end));
            database.insertOrThrow("items", null, row);
            start = end;
        } while (start < value.length());
    }

    private static class Helper extends SQLiteOpenHelper {

        Helper(Context context) {
            // By default Android deletes a damaged database. Keep the file instead.
            super(context, "finance-tracker.db", null, 1, (database) -> {});
        }

        @Override
        public void onCreate(SQLiteDatabase database) {
            database.execSQL(
                "CREATE TABLE items (name TEXT NOT NULL, part INTEGER NOT NULL, value TEXT NOT NULL, PRIMARY KEY (name, part))"
            );
        }

        @Override
        public void onUpgrade(SQLiteDatabase database, int oldVersion, int newVersion) {}
    }
}
