import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Member } from '@/types/family';
import { getInitials } from '@/utils/treeHelpers';

interface AvatarProps {
  member: Pick<Member, 'firstName' | 'lastName' | 'photoUri' | 'avatarColor' | 'deathDate'>;
  size?: number;
}

export function Avatar({ member, size = 48 }: AvatarProps) {
  const [imageFailed, setImageFailed] = React.useState(false);

  React.useEffect(() => {
    setImageFailed(false);
  }, [member.photoUri]);
  const bg = member.avatarColor || '#2563EB';
  const initials = getInitials(member);
  const fontSize = Math.max(12, Math.round(size * 0.36));

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
        },
      ]}
    >
      {member.photoUri && !imageFailed ? (
        <Image
          source={{ uri: member.photoUri }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          contentFit="cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
      )}
      {member.deathDate ? (
        <View
          style={[
            styles.memorialDot,
            {
              width: Math.max(10, Math.round(size * 0.24)),
              height: Math.max(10, Math.round(size * 0.24)),
              borderRadius: Math.max(6, Math.round(size * 0.12)),
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  memorialDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: '#64748B',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
