import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { globalStyles } from '@/styles/globalStyle';

export default function HomeScreen() {
    const families = [
        { id: '1', name: 'Doe Family', members: 4 },
        { id: '2', name: 'Smith Family', members: 9 },
        { id: '3', name: 'Mark Family', members: 11 },
        { id: '4', name: 'Jones Family', members: 6 },
    ];

    const router = useRouter();

    const handleNewPress = () => {
        router.push('/register-family');
    }

    const handleFamilyPress = () => {
        router.push('/family/1');
    }

    return (
        <>
        <Stack.Screen
            options={{
                headerShown: false,
            }}
        />
        <SafeAreaView style={globalStyles.container}>
            {/* Header Navigation */}
            <View style={globalStyles.headerNavigation}>
                <Text style={globalStyles.headerTitle}>Family Tree</Text>
                <View style={globalStyles.headerProfile}>
                    <Image source={require('@/assets/images/user-icon.png')} style={globalStyles.profile}/>
                </View>
            </View>
            {/* Header Navigation End */}
            {/* Content */}
            <View style={globalStyles.content}>
                <View style={globalStyles.greetingContainer}>
                    <Text style={{fontSize: 20}}>Hello,
                        <Text style={{fontWeight: 'bold'}}> John Doe!</Text>
                    </Text>
                    <Text style={{fontWeight: 'light', color: '#666'}}>Have a nice day!</Text>
                </View>
                <View style={globalStyles.buttonContainer}>
                    <TouchableOpacity style={globalStyles.button} onPress={handleNewPress}>
                        <Text style={globalStyles.buttonText}>New Family</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={globalStyles.button}>
                        <Text style={globalStyles.buttonText}>Timeline</Text>
                    </TouchableOpacity>
                </View>
                <Text style={globalStyles.contentTitle}>Families</Text>
                <ScrollView style={globalStyles.scrollView} contentContainerStyle={globalStyles.scrollViewContainer}>

                    {families.map((family) => (
                        <TouchableOpacity style={globalStyles.contentContainer} onPress={handleFamilyPress}>
                            {/* --- MODIFIED ICON --- */}
                            {/* This View creates the circular background */}
                            <View style={globalStyles.cardBorder}>
                                <View style={globalStyles.cardIcon}>
                                    {/* This Text displays the first letter of the family name */}
                                    <Text style={globalStyles.cardIconText}>
                                        {family.name.charAt(0)}
                                    </Text>
                                </View>
                            </View>
                            {/* --- END MODIFIED ICON --- */}

                            <View style={globalStyles.cardContent}>
                                <Text style={{fontSize: 16, fontWeight: 'bold'}}>{family.name}</Text>
                                <Text style={{fontSize: 14, color: '#666'}}>Members: {family.members}</Text>
                            </View>
                        </TouchableOpacity>
                    ))}

                </ScrollView>
            </View>
            {/* Content End */}
        </SafeAreaView>
        </>
    );
}