import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { MemberInput, useFamilyStore } from '@/store/FamilyContext';
import { Gender, Member, RelationshipType, SocialLink } from '@/types/family';
import { isValidImageInput, pickImagesFromDevice } from '@/utils/media';
import { AVATAR_PALETTE } from '@/utils/constants';
import { generateId } from '@/utils/storage';
import { getFullName, isValidEmail, isValidIsoDate } from '@/utils/treeHelpers';

interface MemberFormModalProps {
  visible: boolean;
  familyId: string;
  editingMember?: Member | null;
  presetLink?: { relatedMemberId: string; relation: RelationshipType } | null;
  onClose: () => void;
  onSaved?: (member: Member) => void;
}

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'other', label: 'Other' },
];

const RELATIONS: { value: RelationshipType; label: string }[] = [
  { value: 'child', label: 'Child of' },
  { value: 'parent', label: 'Parent of' },
  { value: 'spouse', label: 'Partner of' },
  { value: 'sibling', label: 'Sibling of' },
];

export function MemberFormModal({
  visible,
  familyId,
  editingMember,
  presetLink,
  onClose,
  onSaved,
}: MemberFormModalProps) {
  const { members, addMember, updateMember } = useFamilyStore();
  const { width: windowWidth } = useWindowDimensions();
  const isCompact = windowWidth < 420;
  const familyMembers = members.filter((m) => m.familyId === familyId);

  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [gender, setGender] = useState<Gender>('female');
  const [birthDate, setBirthDate] = useState('');
  const [deathDate, setDeathDate] = useState('');
  const [photoUri, setPhotoUri] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_PALETTE[0]);

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);

  const [occupation, setOccupation] = useState('');
  const [bio, setBio] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [trivia, setTrivia] = useState('');

  const [linkMemberId, setLinkMemberId] = useState<string>('');
  const [linkRelation, setLinkRelation] = useState<RelationshipType>('child');
  const [pickingPhoto, setPickingPhoto] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!visible) return;
    setErrors({});
    if (editingMember) {
      setFirstName(editingMember.firstName);
      setMiddleName(editingMember.middleName ?? '');
      setLastName(editingMember.lastName);
      setNickname(editingMember.nickname ?? '');
      setGender(editingMember.gender);
      setBirthDate(editingMember.birthDate ?? '');
      setDeathDate(editingMember.deathDate ?? '');
      setPhotoUri(editingMember.photoUri ?? '');
      setAvatarColor(editingMember.avatarColor ?? AVATAR_PALETTE[0]);
      setPhone(editingMember.phone ?? '');
      setEmail(editingMember.email ?? '');
      setAddress(editingMember.address ?? '');
      setSocialLinks(editingMember.socialLinks ?? []);
      setOccupation(editingMember.occupation ?? '');
      setBio(editingMember.bio ?? '');
      setMedicalNotes(editingMember.medicalNotes ?? '');
      setTrivia(editingMember.trivia ?? '');
      setLinkMemberId('');
    } else {
      setFirstName('');
      setMiddleName('');
      setLastName('');
      setNickname('');
      setGender('female');
      setBirthDate('');
      setDeathDate('');
      setPhotoUri('');
      setAvatarColor(AVATAR_PALETTE[familyMembers.length % AVATAR_PALETTE.length]);
      setPhone('');
      setEmail('');
      setAddress('');
      setSocialLinks([]);
      setOccupation('');
      setBio('');
      setMedicalNotes('');
      setTrivia('');
      if (presetLink) {
        setLinkMemberId(presetLink.relatedMemberId);
        setLinkRelation(presetLink.relation);
      } else {
        setLinkMemberId('');
        setLinkRelation('child');
      }
    }
  }, [editingMember, familyMembers.length, presetLink, visible]);

  const addSocialRow = () => {
    setSocialLinks((prev) => [
      ...prev,
      { id: generateId('soc'), platform: 'Instagram', urlOrHandle: '' },
    ]);
  };

  const updateSocialRow = (id: string, field: 'platform' | 'urlOrHandle', val: string) => {
    setSocialLinks((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: val } : row))
    );
  };

  const removeSocialRow = (id: string) => {
    setSocialLinks((prev) => prev.filter((row) => row.id !== id));
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!firstName.trim()) {
      nextErrors.firstName = 'First name is required.';
    }
    if (!lastName.trim()) {
      nextErrors.lastName = 'Last name is required.';
    }
    if (birthDate.trim() && !isValidIsoDate(birthDate)) {
      nextErrors.birthDate = 'Use YYYY-MM-DD format (e.g. 1990-05-14).';
    }
    if (deathDate.trim() && !isValidIsoDate(deathDate)) {
      nextErrors.deathDate = 'Use YYYY-MM-DD format (e.g. 2022-11-08).';
    }
    if (
      birthDate.trim() &&
      deathDate.trim() &&
      isValidIsoDate(birthDate) &&
      isValidIsoDate(deathDate) &&
      deathDate.trim() < birthDate.trim()
    ) {
      nextErrors.deathDate = 'Death date cannot be earlier than birth date.';
    }
    if (email.trim() && !isValidEmail(email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (photoUri.trim() && !isValidImageInput(photoUri)) {
      nextErrors.photoUri = 'Use a picked image or a valid http(s)/data image URL.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePickProfilePhoto = async () => {
    setPickingPhoto(true);
    try {
      const picked = await pickImagesFromDevice({
        allowsMultiple: false,
        aspect: [1, 1],
        maxWebDimension: 512,
      });
      if (picked.length > 0) {
        setPhotoUri(picked[0]);
        setErrors((prev) => {
          const next = { ...prev };
          delete next.photoUri;
          return next;
        });
      }
    } finally {
      setPickingPhoto(false);
    }
  };

  const handleSave = () => {
    if (!validate()) return;

    const cleanedSocial = socialLinks
      .map((s) => ({
        ...s,
        platform: s.platform.trim() || 'Website',
        urlOrHandle: s.urlOrHandle.trim(),
      }))
      .filter((s) => s.urlOrHandle.length > 0);

    const payload: MemberInput = {
      familyId,
      firstName,
      middleName,
      lastName,
      nickname,
      gender,
      birthDate,
      deathDate,
      photoUri,
      avatarColor,
      phone,
      email,
      address,
      socialLinks: cleanedSocial,
      occupation,
      bio,
      medicalNotes,
      trivia,
    };

    if (editingMember) {
      updateMember(editingMember.id, payload);
      onSaved?.({ ...editingMember, ...payload, socialLinks: cleanedSocial });
      onClose();
      return;
    }

    const res = addMember(
      payload,
      linkMemberId
        ? {
            relatedMemberId: linkMemberId,
            relation: linkRelation,
          }
        : undefined
    );

    if (res.error) {
      setErrors({ link: res.error });
      return;
    }

    onSaved?.(res.member);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView
        edges={Platform.OS === 'ios' ? ['bottom', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}
        style={styles.root}
      >
        <KeyboardAvoidingView
          style={styles.root}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {editingMember ? 'Edit Member' : 'Add Family Member'}
            </Text>
            <TouchableOpacity onPress={handleSave} style={styles.savePill}>
              <Text style={styles.saveText}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            {/* Basic Info */}
            <Text style={styles.sectionHeading}>Basic Information</Text>
            <View style={styles.card}>
              <View style={isCompact ? styles.colStack : styles.rowTwo}>
                <View style={isCompact ? undefined : styles.halfCol}>
                  <Text style={styles.label}>First Name *</Text>
                  <TextInput
                    style={[styles.input, errors.firstName && styles.inputError]}
                    placeholder="e.g. Elena"
                    placeholderTextColor="#94A3B8"
                    value={firstName}
                    onChangeText={setFirstName}
                  />
                  {errors.firstName ? <Text style={styles.errorText}>{errors.firstName}</Text> : null}
                </View>
                <View style={isCompact ? undefined : styles.halfCol}>
                  <Text style={styles.label}>Last Name *</Text>
                  <TextInput
                    style={[styles.input, errors.lastName && styles.inputError]}
                    placeholder="e.g. Doe"
                    placeholderTextColor="#94A3B8"
                    value={lastName}
                    onChangeText={setLastName}
                  />
                  {errors.lastName ? <Text style={styles.errorText}>{errors.lastName}</Text> : null}
                </View>
              </View>

              <View style={isCompact ? styles.colStack : styles.rowTwo}>
                <View style={isCompact ? undefined : styles.halfCol}>
                  <Text style={styles.label}>Middle Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Optional"
                    placeholderTextColor="#94A3B8"
                    value={middleName}
                    onChangeText={setMiddleName}
                  />
                </View>
                <View style={isCompact ? undefined : styles.halfCol}>
                  <Text style={styles.label}>Nickname</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Ellie"
                    placeholderTextColor="#94A3B8"
                    value={nickname}
                    onChangeText={setNickname}
                  />
                </View>
              </View>

            <Text style={styles.label}>Gender</Text>
            <View style={styles.chipRow}>
              {GENDERS.map((g) => {
                const active = gender === g.value;
                return (
                  <TouchableOpacity
                    key={g.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setGender(g.value)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{g.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={isCompact ? styles.colStack : styles.rowTwo}>
              <View style={isCompact ? undefined : styles.halfCol}>
                <Text style={styles.label}>Birth Date (YYYY-MM-DD)</Text>
                <TextInput
                  style={[styles.input, errors.birthDate && styles.inputError]}
                  placeholder="1985-06-15"
                  placeholderTextColor="#94A3B8"
                  value={birthDate}
                  onChangeText={setBirthDate}
                />
                {errors.birthDate ? <Text style={styles.errorText}>{errors.birthDate}</Text> : null}
              </View>
              <View style={isCompact ? undefined : styles.halfCol}>
                <Text style={styles.label}>Death Date (Optional)</Text>
                <TextInput
                  style={[styles.input, errors.deathDate && styles.inputError]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#94A3B8"
                  value={deathDate}
                  onChangeText={setDeathDate}
                />
                {errors.deathDate ? <Text style={styles.errorText}>{errors.deathDate}</Text> : null}
              </View>
            </View>

            <Text style={styles.label}>Profile Photo</Text>
            <View style={styles.photoPickerRow}>
              <Avatar
                member={{
                  firstName: firstName || 'A',
                  lastName: lastName || 'B',
                  photoUri: photoUri || undefined,
                  avatarColor,
                  deathDate: deathDate || undefined,
                }}
                size={64}
              />
              <View style={styles.photoPickerActions}>
                <View style={styles.photoButtonsRow}>
                  <TouchableOpacity
                    style={styles.photoUploadBtn}
                    onPress={handlePickProfilePhoto}
                    disabled={pickingPhoto}
                  >
                    <Ionicons name="image-outline" size={16} color="#FFFFFF" />
                    <Text style={styles.photoUploadText}>
                      {pickingPhoto ? 'Loading...' : photoUri ? 'Change Photo' : 'Choose Photo'}
                    </Text>
                  </TouchableOpacity>
                  {photoUri ? (
                    <TouchableOpacity
                      style={styles.photoRemoveBtn}
                      onPress={() => setPhotoUri('')}
                    >
                      <Ionicons name="trash-outline" size={15} color="#DC2626" />
                      <Text style={styles.photoRemoveText}>Remove</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                <TextInput
                  style={[styles.input, errors.photoUri && styles.inputError]}
                  placeholder="Or paste an image URL (https://...)"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  value={photoUri.startsWith('data:') ? '' : photoUri}
                  onChangeText={setPhotoUri}
                />
                {photoUri.startsWith('data:') ? (
                  <Text style={styles.helperText}>Saved local photo attached</Text>
                ) : null}
                {errors.photoUri ? <Text style={styles.errorText}>{errors.photoUri}</Text> : null}
              </View>
            </View>

            <Text style={styles.label}>Avatar Accent Color</Text>
            <View style={styles.colorRow}>
              {AVATAR_PALETTE.map((hex) => (
                <TouchableOpacity
                  key={hex}
                  onPress={() => setAvatarColor(hex)}
                  style={[
                    styles.colorDot,
                    { backgroundColor: hex },
                    avatarColor === hex && styles.colorDotSelected,
                  ]}
                >
                  {avatarColor === hex ? <Ionicons name="checkmark" size={14} color="#FFF" /> : null}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Optional Initial Relationship when adding */}
          {!editingMember && familyMembers.length > 0 ? (
            <>
              <Text style={styles.sectionHeading}>Initial Relationship (Optional)</Text>
              <View style={styles.card}>
                <Text style={styles.helperText}>
                  Connect this new member directly into the family tree.
                </Text>
                <View style={styles.chipRow}>
                  {RELATIONS.map((rel) => {
                    const active = linkRelation === rel.value;
                    return (
                      <TouchableOpacity
                        key={rel.value}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setLinkRelation(rel.value)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {rel.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.label}>Select Existing Member</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
                  <View style={styles.memberPickerRow}>
                    <TouchableOpacity
                      style={[styles.memberPill, !linkMemberId && styles.memberPillActive]}
                      onPress={() => setLinkMemberId('')}
                    >
                      <Text
                        style={[
                          styles.memberPillText,
                          !linkMemberId && styles.memberPillTextActive,
                        ]}
                      >
                        None (Link later)
                      </Text>
                    </TouchableOpacity>
                    {familyMembers.map((fm) => {
                      const active = linkMemberId === fm.id;
                      return (
                        <TouchableOpacity
                          key={fm.id}
                          style={[styles.memberPill, active && styles.memberPillActive]}
                          onPress={() => setLinkMemberId(fm.id)}
                        >
                          <Text
                            style={[
                              styles.memberPillText,
                              active && styles.memberPillTextActive,
                            ]}
                          >
                            {getFullName(fm)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
                {errors.link ? <Text style={styles.errorText}>{errors.link}</Text> : null}
              </View>
            </>
          ) : null}

          {/* Contact Information */}
          <Text style={styles.sectionHeading}>Contact Information</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="+1 (555) 234-5678"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={[styles.input, errors.email && styles.inputError]}
              placeholder="name@example.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}

            <Text style={styles.label}>Current Address / Location</Text>
            <TextInput
              style={styles.input}
              placeholder="Street, City, State / Country"
              placeholderTextColor="#94A3B8"
              value={address}
              onChangeText={setAddress}
            />

            <View style={styles.subHeaderRow}>
              <Text style={styles.label}>Social Media Links</Text>
              <TouchableOpacity onPress={addSocialRow} style={styles.inlineAddBtn}>
                <Ionicons name="add-circle-outline" size={16} color="#0F766E" />
                <Text style={styles.inlineAddText}>Add Link</Text>
              </TouchableOpacity>
            </View>

            {socialLinks.map((row) => (
              <View key={row.id} style={styles.socialRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Platform (e.g. Instagram)"
                  placeholderTextColor="#94A3B8"
                  value={row.platform}
                  onChangeText={(v) => updateSocialRow(row.id, 'platform', v)}
                />
                <TextInput
                  style={[styles.input, { flex: 1.5 }]}
                  placeholder="@handle or https://..."
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  value={row.urlOrHandle}
                  onChangeText={(v) => updateSocialRow(row.id, 'urlOrHandle', v)}
                />
                <TouchableOpacity onPress={() => removeSocialRow(row.id)} style={styles.trashBtn}>
                  <Ionicons name="trash-outline" size={18} color="#DC2626" />
                </TouchableOpacity>
              </View>
            ))}
          </View>

          {/* Additional Notes */}
          <Text style={styles.sectionHeading}>Additional Notes</Text>
          <View style={styles.card}>
            <Text style={styles.label}>Occupation</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Architect, Teacher, Student"
              placeholderTextColor="#94A3B8"
              value={occupation}
              onChangeText={setOccupation}
            />

            <Text style={styles.label}>Biography</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Life story, hobbies, background..."
              placeholderTextColor="#94A3B8"
              multiline
              value={bio}
              onChangeText={setBio}
            />

            <Text style={styles.label}>Medical / Allergy Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Allergies, blood type, important health notes..."
              placeholderTextColor="#94A3B8"
              multiline
              value={medicalNotes}
              onChangeText={setMedicalNotes}
            />

            <Text style={styles.label}>General Family Trivia</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Fun facts, favorite dishes, memorable quotes..."
              placeholderTextColor="#94A3B8"
              multiline
              value={trivia}
              onChangeText={setTrivia}
            />
          </View>

          <TouchableOpacity style={styles.bottomSubmitBtn} onPress={handleSave}>
            <Text style={styles.bottomSubmitText}>
              {editingMember ? 'Save Changes' : 'Save Member'}
            </Text>
          </TouchableOpacity>

          <View style={{ height: 32 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    minHeight: 60,
  },
  headerBtn: {
    minHeight: 44,
    minWidth: 64,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  cancelText: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  savePill: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 18,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: 999,
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  scrollContent: {
    padding: 16,
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 12,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
    marginBottom: 8,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  colStack: {
    gap: 10,
  },
  halfCol: {
    flex: 1,
  },
  bottomSubmitBtn: {
    backgroundColor: '#0F766E',
    minHeight: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  bottomSubmitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 4,
    marginTop: 2,
  },
  helperText: {
    fontSize: 13,
    color: '#64748B',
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
  textArea: {
    minHeight: 74,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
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
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  colorDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorDotSelected: {
    borderWidth: 2.5,
    borderColor: '#0F172A',
  },
  memberPickerRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  memberPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  memberPillActive: {
    backgroundColor: '#CCFBF1',
    borderColor: '#0F766E',
  },
  memberPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  memberPillTextActive: {
    color: '#0F766E',
  },
  subHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  inlineAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineAddText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
  },
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trashBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
  },
  photoPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 4,
  },
  photoPickerActions: {
    flex: 1,
    gap: 8,
  },
  photoButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F766E',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  photoUploadText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  photoRemoveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  photoRemoveText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '700',
  },
});
