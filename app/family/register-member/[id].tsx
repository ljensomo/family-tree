import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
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

import { Avatar } from '@/components/Avatar';
import { useFamilyStore } from '@/store/FamilyContext';
import { Gender, RelationshipType } from '@/types/family';
import { isValidImageInput, pickImagesFromDevice } from '@/utils/media';
import { AVATAR_PALETTE } from '@/utils/constants';
import { getFullName, isValidEmail, isValidIsoDate } from '@/utils/treeHelpers';

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'other', label: 'Other' },
];

export default function RegisterMemberScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { families, members, addMember } = useFamilyStore();

  const family = useMemo(() => families.find((f) => f.id === id) ?? null, [families, id]);
  const familyMembers = useMemo(
    () => members.filter((m) => m.familyId === id),
    [id, members]
  );

  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [gender, setGender] = useState<Gender>('female');
  const [birthDate, setBirthDate] = useState('');
  const [photoUri, setPhotoUri] = useState('');
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [occupation, setOccupation] = useState('');
  const [relatedMemberId, setRelatedMemberId] = useState('');
  const [relation, setRelation] = useState<RelationshipType>('child');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handlePickPhoto = async () => {
    setPickingPhoto(true);
    try {
      const picked = await pickImagesFromDevice({
        allowsMultiple: false,
        aspect: [1, 1],
        maxWebDimension: 512,
      });
      if (picked.length > 0) {
        setPhotoUri(picked[0]);
      }
    } finally {
      setPickingPhoto(false);
    }
  };

  const handleSubmit = () => {
    const nextErrors: Record<string, string> = {};
    if (!firstName.trim()) nextErrors.firstName = 'First name is required.';
    if (!lastName.trim()) nextErrors.lastName = 'Last name is required.';
    if (birthDate.trim() && !isValidIsoDate(birthDate)) {
      nextErrors.birthDate = 'Use YYYY-MM-DD format.';
    }
    if (email.trim() && !isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (photoUri.trim() && !isValidImageInput(photoUri)) {
      nextErrors.photoUri = 'Use a valid image URL or uploaded photo.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !family) return;

    const res = addMember(
      {
        familyId: family.id,
        firstName,
        middleName,
        lastName,
        nickname,
        gender,
        birthDate,
        photoUri,
        phone,
        email,
        occupation,
      },
      relatedMemberId ? { relatedMemberId, relation } : undefined
    );

    if (res.error) {
      setErrors({ link: res.error });
      return;
    }

    router.back();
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
            {family ? `Add to ${family.name}` : 'Register Member'}
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
              <Text style={styles.label}>Profile Photo</Text>
              <View style={styles.photoRow}>
                <Avatar
                  member={{
                    firstName: firstName || 'A',
                    lastName: lastName || 'B',
                    photoUri: photoUri || undefined,
                    avatarColor: AVATAR_PALETTE[0],
                  }}
                  size={56}
                />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      style={styles.photoBtn}
                      onPress={handlePickPhoto}
                      disabled={pickingPhoto}
                    >
                      <Ionicons name="image-outline" size={15} color="#FFFFFF" />
                      <Text style={styles.photoBtnText}>
                        {pickingPhoto ? 'Loading...' : photoUri ? 'Change' : 'Choose Photo'}
                      </Text>
                    </TouchableOpacity>
                    {photoUri ? (
                      <TouchableOpacity
                        style={styles.photoClearBtn}
                        onPress={() => setPhotoUri('')}
                      >
                        <Text style={styles.photoClearText}>Remove</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <TextInput
                    style={[styles.input, errors.photoUri && styles.inputError]}
                    placeholder="Or paste image URL (https://...)"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    value={photoUri.startsWith('data:') ? '' : photoUri}
                    onChangeText={setPhotoUri}
                  />
                  {errors.photoUri ? <Text style={styles.errorText}>{errors.photoUri}</Text> : null}
                </View>
              </View>

              <Text style={styles.label}>First Name *</Text>
              <TextInput
                style={[styles.input, errors.firstName && styles.inputError]}
                placeholder="First Name"
                placeholderTextColor="#94A3B8"
                value={firstName}
                onChangeText={setFirstName}
              />
              {errors.firstName ? <Text style={styles.errorText}>{errors.firstName}</Text> : null}

              <Text style={styles.label}>Middle Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Middle Name (optional)"
                placeholderTextColor="#94A3B8"
                value={middleName}
                onChangeText={setMiddleName}
              />

              <Text style={styles.label}>Last Name *</Text>
              <TextInput
                style={[styles.input, errors.lastName && styles.inputError]}
                placeholder="Last Name"
                placeholderTextColor="#94A3B8"
                value={lastName}
                onChangeText={setLastName}
              />
              {errors.lastName ? <Text style={styles.errorText}>{errors.lastName}</Text> : null}

              <Text style={styles.label}>Nickname</Text>
              <TextInput
                style={styles.input}
                placeholder="Optional nickname"
                placeholderTextColor="#94A3B8"
                value={nickname}
                onChangeText={setNickname}
              />

              <Text style={styles.label}>Gender</Text>
              <View style={styles.chipRow}>
                {GENDERS.map((g) => (
                  <TouchableOpacity
                    key={g.value}
                    style={[styles.chip, gender === g.value && styles.chipActive]}
                    onPress={() => setGender(g.value)}
                  >
                    <Text style={[styles.chipText, gender === g.value && styles.chipTextActive]}>
                      {g.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Birth Date (YYYY-MM-DD)</Text>
              <TextInput
                style={[styles.input, errors.birthDate && styles.inputError]}
                placeholder="1992-08-15"
                placeholderTextColor="#94A3B8"
                value={birthDate}
                onChangeText={setBirthDate}
              />
              {errors.birthDate ? <Text style={styles.errorText}>{errors.birthDate}</Text> : null}

              <Text style={styles.label}>Phone</Text>
              <TextInput
                style={styles.input}
                placeholder="+1 (555) 123-4567"
                placeholderTextColor="#94A3B8"
                value={phone}
                onChangeText={setPhone}
              />

              <Text style={styles.label}>Email</Text>
              <TextInput
                style={[styles.input, errors.email && styles.inputError]}
                placeholder="name@example.com"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
              {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}

              <Text style={styles.label}>Occupation</Text>
              <TextInput
                style={styles.input}
                placeholder="Occupation (optional)"
                placeholderTextColor="#94A3B8"
                value={occupation}
                onChangeText={setOccupation}
              />

              {familyMembers.length > 0 ? (
                <>
                  <Text style={styles.label}>Link Relationship (Optional)</Text>
                  <View style={styles.chipRow}>
                    {(['child', 'parent', 'spouse', 'sibling'] as RelationshipType[]).map((r) => (
                      <TouchableOpacity
                        key={r}
                        style={[styles.chip, relation === r && styles.chipActive]}
                        onPress={() => setRelation(r)}
                      >
                        <Text style={[styles.chipText, relation === r && styles.chipTextActive]}>
                          {r.charAt(0).toUpperCase() + r.slice(1)} of
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.chipRow}>
                      <TouchableOpacity
                        style={[styles.chip, !relatedMemberId && styles.chipActive]}
                        onPress={() => setRelatedMemberId('')}
                      >
                        <Text
                          style={[styles.chipText, !relatedMemberId && styles.chipTextActive]}
                        >
                          None
                        </Text>
                      </TouchableOpacity>
                      {familyMembers.map((fm) => (
                        <TouchableOpacity
                          key={fm.id}
                          style={[styles.chip, relatedMemberId === fm.id && styles.chipActive]}
                          onPress={() => setRelatedMemberId(fm.id)}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              relatedMemberId === fm.id && styles.chipTextActive,
                            ]}
                          >
                            {getFullName(fm)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                  {errors.link ? <Text style={styles.errorText}>{errors.link}</Text> : null}
                </>
              ) : null}

              <View style={styles.actions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
                  <Text style={styles.submitText}>Save Member</Text>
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
    width: 44,
    height: 44,
    borderRadius: 22,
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
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0F172A',
  },
  inputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  chipActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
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
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0F766E',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  photoBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  photoClearBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  photoClearText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },
});
