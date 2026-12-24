import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useFamilyStore } from '@/store/FamilyContext';

export default function RegisterFamilyScreen() {
  const router = useRouter();
  const { familyId } = useLocalSearchParams<{ familyId?: string }>();
  const { families, addFamily, updateFamily } = useFamilyStore();

  const editingFamily = familyId ? families.find((f) => f.id === familyId) : undefined;

  const [familyName, setFamilyName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingFamily) {
      setFamilyName(editingFamily.name);
      setDescription(editingFamily.description);
    }
  }, [editingFamily]);

  const handleSubmit = () => {
    if (!familyName.trim()) {
      setError('Please enter a family name.');
      return;
    }
    setError(null);

    if (editingFamily) {
      updateFamily(editingFamily.id, { name: familyName, description });
      router.back();
      return;
    }

    const created = addFamily({ name: familyName, description });
    router.replace({
      pathname: '/family/[id]',
      params: { id: created.id },
    });
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {editingFamily ? 'Edit Family' : 'Create New Family'}
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
              <View style={styles.iconCircle}>
                <Ionicons name="home-outline" size={26} color="#0F766E" />
              </View>
              <Text style={styles.cardTitle}>
                {editingFamily ? 'Update Family Details' : 'Name Your Family Tree'}
              </Text>
              <Text style={styles.cardSub}>
                Give your tree a recognizable name and an optional short story or origin note.
              </Text>

              <View style={styles.field}>
                <Text style={styles.label}>Family Name *</Text>
                <TextInput
                  style={[styles.input, error && styles.inputError]}
                  placeholder="e.g. Anderson Family"
                  placeholderTextColor="#94A3B8"
                  value={familyName}
                  onChangeText={(v) => {
                    setFamilyName(v);
                    if (error) setError(null);
                  }}
                />
                {error ? <Text style={styles.errorText}>{error}</Text> : null}
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Description / Origins</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Where is your family from? Any notes you want to remember..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  value={description}
                  onChangeText={setDescription}
                />
              </View>

              <View style={styles.actions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
                  <Text style={styles.submitText}>
                    {editingFamily ? 'Save Changes' : 'Create Family'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  content: {
    padding: 16,
    maxWidth: 620,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardSub: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#0F172A',
  },
  inputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  textArea: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  cancelText: {
    fontWeight: '700',
    color: '#475569',
    fontSize: 15,
  },
  submitBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: '#0F766E',
    alignItems: 'center',
  },
  submitText: {
    fontWeight: '700',
    color: '#FFFFFF',
    fontSize: 15,
  },
});
