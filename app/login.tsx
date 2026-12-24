import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useFamilyStore } from '@/store/FamilyContext';

export default function LoginScreen() {
    // State to hold the username and password
    const [username, setUsername] = React.useState('');
    const [password, setPassword] = React.useState('');
    const { setUserName } = useFamilyStore();

    const router = useRouter();

    // Handle the email/password login button press
    const handleLoginPress = () => {
        if (username.trim()) {
            setUserName(username.trim());
        }
        router.replace('/');
    };

    // Handle the Google login button press
    const handleGoogleLoginPress = () => {
        // Placeholder for Google login logic.
        console.log('Attempting to log in with Google...');
    };

    return (
        <>
            {/* Configure the screen options for Expo Router */}
            <Stack.Screen
                options={{
                    headerShown: false,
                }}
            />
            {/* Safe area view to handle notches and other device-specific areas */}
            <SafeAreaView style={styles.container}>
                {/* Background gradient for a modern look */}
                <LinearGradient
                    colors={['#526b93', '#1e3a5f']}
                    style={styles.background}
                />
                
                {/* Main Content Section */}
                <View style={styles.content}>
                    {/* Greeting Container */}
                    <View style={styles.greetingContainer}>
                        <Text style={styles.welcomeText}>Welcome Back!</Text>
                        <Text style={styles.subtitleText}>Please log in to your account.</Text>
                    </View>

                    {/* Login Form Container */}
                    <View style={styles.formContainer}>
                        {/* Username Input Field */}
                        <TextInput
                            style={styles.input}
                            placeholder="Email or Username"
                            placeholderTextColor="#666"
                            autoCapitalize="none"
                            value={username}
                            onChangeText={setUsername}
                        />
                        {/* Password Input Field */}
                        <TextInput
                            style={styles.input}
                            placeholder="Password"
                            placeholderTextColor="#666"
                            secureTextEntry
                            value={password}
                            onChangeText={setPassword}
                        />
                        {/* Login Button */}
                        <TouchableOpacity style={styles.buttonActive} onPress={handleLoginPress}>
                            <Text style={styles.buttonActiveText}>Login</Text>
                        </TouchableOpacity>

                        {/* Separator for login options */}
                        <View style={styles.separatorContainer}>
                            <View style={styles.separatorLine} />
                            <Text style={styles.separatorText}>OR</Text>
                            <View style={styles.separatorLine} />
                        </View>

                        {/* Google Login Button */}
                        <TouchableOpacity style={styles.googleButton} onPress={handleGoogleLoginPress}>
                            <Ionicons name="logo-google" size={24} color="#fff" style={styles.googleIcon} />
                            <Text style={styles.googleButtonText}>Sign in with Google</Text>
                        </TouchableOpacity>
                    </View>
                </View>
                {/* End of Main Content */}
            </SafeAreaView>
        </>
    );
}

// StyleSheet for the component
const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    background: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height: '100%',
    },
    content: {
        flex: 1,
        paddingHorizontal: 25,
        justifyContent: 'center',
        alignItems: 'center',
    },
    greetingContainer: {
        marginBottom: 40,
        alignItems: 'center',
    },
    welcomeText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#fff',
    },
    subtitleText: {
        fontWeight: '300',
        color: '#fff',
        marginTop: 5,
        fontSize: 16,
    },
    formContainer: {
        width: '100%',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        padding: 25,
        borderRadius: 20,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 5,
            },
            android: {
                elevation: 5,
            },
        }),
    },
    input: {
        height: 50,
        width: '100%',
        backgroundColor: '#fff',
        borderColor: '#a5a5a5',
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 15,
        marginBottom: 20,
        fontSize: 16,
        color: '#333',
    },
    buttonActive: {
        backgroundColor: '#1e3a5f',
        padding: 15,
        borderRadius: 15,
        width: '100%',
        marginTop: 10,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 5,
            },
            android: {
                elevation: 5,
            },
        }),
    },
    buttonActiveText: {
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#ffffff',
        fontSize: 18,
    },
    separatorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 20,
        width: '100%',
    },
    separatorLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
    },
    separatorText: {
        marginHorizontal: 10,
        color: '#fff',
        fontWeight: 'bold',
    },
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#4285F4',
        padding: 15,
        borderRadius: 15,
        width: '100%',
        marginTop: 10,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 5,
            },
            android: {
                elevation: 5,
            },
        }),
    },
    googleButtonText: {
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#fff',
        fontSize: 16,
        marginLeft: 10,
    },
    googleIcon: {
        
    },
});
