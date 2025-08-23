import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
    const router = useRouter();
    const handleBackPress = () => {
        router.back();
    }

    const handleNewPress = () => {
        router.push('/family/register-member/1');
    }

    const handleFamilyPress = () => {
        router.push('/family/1');
    }

    const handleFamilyTreePress = () => {
        router.push('/family/family-tree/1');
    }

    return (
        <>
        <Stack.Screen
            options={{
                headerShown: false,
            }}
        />
        <SafeAreaView style={styles.container}>
            {/* Header Navigation */}
            <View style={styles.headerNavigation}>
                <TouchableOpacity onPress={handleBackPress}>
                    <Image source={require('@/assets/images/back-icon.png')} style={{width:30, height: 30, justifyContent: 'center', alignItems: 'center'}}/>
                </TouchableOpacity>
                <View style={styles.headerProfile}>
                    <Image source={require('@/assets/images/user-icon.png')} style={styles.profile}/>
                </View>
            </View>
            {/* Header Navigation End */}
            {/* Content */}
            <View style={styles.content}>
                <View style={styles.greetingContainer}>
                    <Text style={{fontSize: 20, fontWeight: 'bold'}}>Doe Family</Text>
                    <Text style={{fontWeight: 'light', color: '#666'}}>
                        Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
                    </Text>
                </View>
                <View style={styles.buttonContainer}>
                    <TouchableOpacity style={styles.buttonActive} onPress={handleNewPress}>
                        <Text style={styles.buttonActiveText}>New Member</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.button}>
                        <Text style={styles.buttonText} onPress={handleFamilyTreePress}>Family Tree</Text>
                    </TouchableOpacity>
                </View>
                <Text style={styles.contentTitle}>Members</Text>
                <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollViewContainer}>
                    <TouchableOpacity style={styles.familyContainer} onPress={handleFamilyPress}>
                        <View style={styles.cardImage}>
                            <Image source={require('@/assets/images/family-icon.png')} style={{width: 55, height: 55}}/>
                        </View>
                        <View style={styles.cardContent}>
                            <Text style={{fontSize: 16, fontWeight: 'bold'}}>Jane Doe</Text>
                            <Text style={{fontSize: 14, color: '#666'}}>Mother</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.familyContainer}>
                        <View style={styles.cardImage}>
                            <Image source={require('@/assets/images/family-icon.png')} style={{width: 55, height: 55}}/>
                        </View>
                        <View style={styles.cardContent}>
                            <Text style={{fontSize: 16, fontWeight: 'bold'}}>John Doe</Text>
                            <Text style={{fontSize: 14, color: '#666'}}>Father</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.familyContainer}>
                        <View style={styles.cardImage}>
                            <Image source={require('@/assets/images/family-icon.png')} style={{width: 55, height: 55}}/>
                        </View>
                        <View style={styles.cardContent}>
                            <Text style={{fontSize: 16, fontWeight: 'bold'}}>Alice Smith</Text>
                            <Text style={{fontSize: 14, color: '#666'}}>Grandmother</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.familyContainer}>
                        <View style={styles.cardImage}>
                            <Image source={require('@/assets/images/family-icon.png')} style={{width: 55, height: 55}}/>
                        </View>
                        <View style={styles.cardContent}>
                            <Text style={{fontSize: 16, fontWeight: 'bold'}}>Jack Doe</Text>
                            <Text style={{fontSize: 14, color: '#666'}}>Sibling</Text>
                        </View>
                    </TouchableOpacity>
                </ScrollView>
            </View>
            {/* Content End */}
        </SafeAreaView>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexGrow: 1,
        backgroundColor: '#F5F5F5',
        fontFamily: 'Roboto',
    },
    headerNavigation: {
        backgroundColor: '#4CAF50',
        padding: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: { 
        fontSize: 22, 
        fontWeight: 'bold',
        color: '#fff'
    },
    headerProfile: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    profile:{
        width: 32,
        height: 32,
    },
    content: {
        padding: 16,
    },
    greetingContainer: {
        marginBottom: 20,
    },
    buttonContainer: {
        flexDirection: 'row',
        marginBottom: 20,
    },
    buttonActive: {
        backgroundColor: '#4CAF50',
        padding: 10,
        borderRadius: 20,
        width: '35%',
        marginRight: 16,
    },
    button: {
        backgroundColor: '#c8d6c9ff',
        padding: 10,
        borderRadius: 20,
        width: '35%',
        marginRight: 16,
    },
    buttonActiveText: {
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#ffffff',
    },
    buttonText: {
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#434343ff',
    },
    contentTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    scrollView: {
        flex: 1,
    },
    scrollViewContainer: {
        
    },
    familyContainer: {
        marginTop: 20,
        backgroundColor: '#ffffff',
        flexDirection: 'row',
        borderRadius: 8,
        borderBottomWidth: 1, // Set the thickness of the border
        borderBottomColor: '#a5a5a5ff',
        borderRightWidth: 1, // Sets the thickness of the border
        borderRightColor: '#a5a5a5ff'
    },
    cardImage:{
        backgroundColor: "#4CAF50",
        width: '25%',
        height: 80,
        borderTopLeftRadius: 8,
        borderBottomLeftRadius: 8,
        borderBottomWidth: 1, // Set the thickness of the border
        borderBottomColor: '#a5a5a5ff',
        borderRightWidth: 1, // Sets the thickness of the border
        borderRightColor: '#a5a5a5ff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardContent:{
        padding: 10,
        width: '75%',
        justifyContent: 'center',
        alignItems: 'flex-start',
    }
});