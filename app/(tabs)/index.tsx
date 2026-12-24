import { Image } from 'expo-image';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      {/* Hero/Header Background */}
      <View style={{ backgroundColor: '#4CAF50', paddingVertical: 75, paddingHorizontal: 16, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, marginBottom: 24 }}>
        <View style={[styles.titleContainer, { marginTop: 0 }]}>
          <Text style={styles.title}>Family Tree App</Text>
          <Image
            source={require('@/assets/images/family.png')}
            style={{ width: 32, height: 32, marginLeft: 8 }}
          />
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.titleContainer}>
          <Text style={styles.contentTitle}>Family Tree Created</Text>
        </View>

        {/* Family Table */}
        <View style={{ marginTop: 24, marginBottom: 16 }}>
          <View style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 8, overflow: 'hidden' }}>
            {/* Table Header */}
            <View style={{ flexDirection: 'row', backgroundColor: '#eee', padding: 8 }}>
              <Text style={{ flex: 2, fontWeight: 'bold', color: '#000' }}>Family Name</Text>
              <Text style={{ flex: 1, fontWeight: 'bold', textAlign: 'right', color: '#000' }}>Total Members</Text>
            </View>
            {/* Table Rows - Dynamic */}
            {[
              { name: 'Doe', display: 'Doe Family', members: 5 },
              { name: 'Smith', display: 'Smith Family', members: 3 },
            ].map((family) => (
              <TouchableOpacity
          key={family.name}
          onPress={() => router.navigate(`/family/${encodeURIComponent(family.name)}`)}
          style={{ flexDirection: 'row', padding: 8, borderTopWidth: 1, borderColor: '#ccc' }}
          activeOpacity={0.7}
              >
          <Text style={{ flex: 2 }}>{family.display}</Text>
          <Text style={{ flex: 1, textAlign: 'right' }}>{family.members}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Add Family Button */}
        <View style={{ alignItems: 'flex-end', marginBottom: 24 }}>
          <TouchableOpacity onPress={() => router.navigate('/register-family')}>
            <Text style={styles.addButton}>
              + Add Family
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#222',
  },
  contentTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222',
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: '#4CAF50',
    color: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
    overflow: 'hidden',
    fontWeight: 'bold',
    textAlign: 'center',
  }
});
