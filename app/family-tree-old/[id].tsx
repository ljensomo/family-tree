import { Redirect, useLocalSearchParams } from 'expo-router';
import React from 'react';

export default function LegacyFamilyTreeRedirect() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <Redirect
      href={{
        pathname: '/family/family-tree/[id]',
        params: { id: id || 'fam_doe' },
      }}
    />
  );
}
