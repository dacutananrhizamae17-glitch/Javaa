// App.js
// Activity 7: Persistent Notes App (AsyncStorage + CRUD), all in one file
// Dacutanan, rhiza mae - BSIT 3A, Northwest Samar State University

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  Alert,
  StatusBar,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ---------------------------------------------------------------
// Theme
// ---------------------------------------------------------------
const colors = {
  paper: '#EDEFF3',
  card: '#F8F9FB',
  ink: '#1B2340',
  softInk: '#4A5578',
  rule: '#C6CCDA',
  seal: '#B23A48',
};

const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'serif',
});

// ---------------------------------------------------------------
// Storage service
// AsyncStorage only stores strings, so we use JSON.stringify()
// before saving and JSON.parse() after reading.
// ---------------------------------------------------------------
const NOTES_KEY = 'persistent_notes';

// READ: get the saved notes array (or an empty array if nothing is saved yet)
async function loadNotes() {
  const raw = await AsyncStorage.getItem(NOTES_KEY);
  return raw ? JSON.parse(raw) : [];
}

// CREATE / UPDATE / DELETE all end here: save the whole updated array
async function saveNotes(notes) {
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

// ---------------------------------------------------------------
// NoteItem: one row in the list with Edit and Delete actions
// ---------------------------------------------------------------
function NoteItem({ note, isEditing, onEdit, onDelete }) {
  return (
    <View style={[styles.row, isEditing && styles.rowEditing]}>
      <View style={styles.stroke} />
      <View style={styles.rowBody}>
        <Text style={styles.noteText}>{note.text}</Text>
        <View style={styles.rowActions}>
          <Pressable onPress={() => onEdit(note)}>
            <Text style={styles.editLink}>{isEditing ? 'Editing...' : 'Edit'}</Text>
          </Pressable>
          <Pressable onPress={() => onDelete(note.id)}>
            <Text style={styles.deleteLink}>Delete</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------
// App
// ---------------------------------------------------------------
export default function App() {
  const [notes, setNotes] = useState([]);
  const [input, setInput] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // READ: load saved notes once, when the app first mounts
  useEffect(() => {
    const init = async () => {
      try {
        const saved = await loadNotes();
        setNotes(saved);
      } catch (err) {
        setError('Could not load your saved notes.');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  // Keeps state and storage in sync: update the screen, then write to storage
  const persist = async (next) => {
    setNotes(next);
    try {
      await saveNotes(next);
      setError(null);
    } catch (err) {
      setError('Could not save your changes.');
    }
  };

  // CREATE and UPDATE share the same input box
  const handleSubmit = async () => {
    const text = input.trim();
    if (!text) return;

    if (editingId) {
      // UPDATE
      await persist(notes.map((n) => (n.id === editingId ? { ...n, text } : n)));
      setEditingId(null);
    } else {
      // CREATE (newest note goes on top)
      const newNote = { id: Date.now().toString(), text };
      await persist([newNote, ...notes]);
    }
    setInput('');
  };

  const startEdit = (note) => {
    setEditingId(note.id);
    setInput(note.text);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setInput('');
  };

  // DELETE
  const handleDelete = (id) => {
    Alert.alert('Delete note', 'This note will be removed for good.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (id === editingId) cancelEdit();
          await persist(notes.filter((n) => n.id !== id));
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.paper} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Ink Notes</Text>
          <Text style={styles.subtitle}>
            Saved on your device, even after you close the app.
          </Text>
          <View style={styles.rule} />
        </View>

        {/* Input: Create / Update */}
        <View style={styles.inputBox}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder={editingId ? 'Edit your note' : 'Write a new note'}
            placeholderTextColor={colors.softInk}
            multiline
          />
          <View style={styles.inputActions}>
            {editingId && (
              <Pressable onPress={cancelEdit}>
                <Text style={styles.cancel}>Cancel</Text>
              </Pressable>
            )}
            <Pressable
              onPress={handleSubmit}
              style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.buttonText}>
                {editingId ? 'Save edit' : 'Add note'}
              </Text>
            </Pressable>
          </View>
        </View>

        {error && <Text style={styles.error}>{error}</Text>}

        {/* List: Read */}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.ink} />
            <Text style={styles.status}>Loading...</Text>
          </View>
        ) : (
          <FlatList
            data={notes}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <NoteItem
                note={item}
                isEditing={item.id === editingId}
                onEdit={startEdit}
                onDelete={handleDelete}
              />
            )}
            ListEmptyComponent={
              <Text style={styles.status}>
                No notes yet. Write your first line above.
              </Text>
            }
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------
// Styles
// ---------------------------------------------------------------
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: { paddingHorizontal: 26, paddingTop: 24 },
  title: {
    fontFamily: serif,
    fontStyle: 'italic',
    fontSize: 40,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: serif,
    fontSize: 15,
    color: colors.softInk,
    marginTop: 6,
  },
  rule: {
    height: 2,
    width: 64,
    backgroundColor: colors.ink,
    marginTop: 20,
  },

  inputBox: { paddingHorizontal: 26, paddingTop: 20 },
  input: {
    fontFamily: serif,
    fontSize: 18,
    color: colors.ink,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.rule,
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  inputActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 12,
  },
  cancel: {
    fontFamily: serif,
    fontSize: 16,
    color: colors.softInk,
    marginRight: 20,
  },
  button: {
    backgroundColor: colors.ink,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 4,
  },
  buttonText: { fontFamily: serif, fontSize: 16, color: colors.paper },
  error: {
    fontFamily: serif,
    fontSize: 15,
    color: colors.seal,
    paddingHorizontal: 26,
    marginTop: 12,
  },

  list: { paddingHorizontal: 26, paddingTop: 12, paddingBottom: 40 },
  center: { alignItems: 'center', paddingVertical: 40 },
  status: {
    fontFamily: serif,
    fontSize: 16,
    color: colors.softInk,
    textAlign: 'center',
    marginTop: 24,
  },

  // NoteItem
  row: {
    flexDirection: 'row',
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.rule,
  },
  rowEditing: { backgroundColor: colors.card },
  stroke: {
    width: 3,
    borderRadius: 2,
    backgroundColor: colors.ink,
    marginRight: 16,
  },
  rowBody: { flex: 1 },
  noteText: {
    fontFamily: serif,
    fontStyle: 'italic',
    fontSize: 19,
    lineHeight: 28,
    color: colors.ink,
  },
  rowActions: { flexDirection: 'row', marginTop: 10 },
  editLink: {
    fontFamily: serif,
    fontSize: 15,
    color: colors.softInk,
    marginRight: 22,
  },
  deleteLink: { fontFamily: serif, fontSize: 15, color: colors.seal },
});
