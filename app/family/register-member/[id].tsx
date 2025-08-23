import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function RegisterFamilyScreen() {

    const [lastName, setLastName] = useState('');
    const [firstName, setFirstName] = useState('');
    const [middleName, setMiddleName] = useState('');
    const [birthdate, setBirthdate] = useState('');
    const router = useRouter();
    const handleBackPress = () => {
        router.back();
    }
    const handleCancelPress = () => {
        router.push('/home');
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
                <Text style={styles.contentTitle}>Register New Member</Text>
                <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollViewContainer}>
                    <View style={styles.inputCard}>
                        <TextInput style={styles.input} placeholder="Family Name" value={lastName} onChangeText={setLastName} placeholderTextColor="#888" />
                    </View>
                    <View style={styles.inputCard}>
                        <TextInput style={styles.input} placeholder="First Name" value={firstName} onChangeText={setFirstName} placeholderTextColor="#888" />
                    </View>
                    <View style={styles.inputCard}>
                        <TextInput style={styles.input} placeholder="Middle Name" value={middleName} onChangeText={setMiddleName} placeholderTextColor="#888" />
                    </View>
                    <View style={styles.inputCard}>
                        <TextInput style={styles.input} placeholder="Birthdate" value={birthdate} onChangeText={setBirthdate} placeholderTextColor="#888" />
                    </View>
                </ScrollView>
                <View style={styles.buttonContainer}>
                    <TouchableOpacity style={styles.buttonActive} onPress={() => {}}>
                        <Text style={styles.buttonActiveText}>Register</Text>
                    </TouchableOpacity>
                </View>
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
        marginTop: 20,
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
    inputCard: {
        marginTop: 20
    },
    input: {
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 10,
        padding: 14,
        fontSize: 16,
        backgroundColor: '#f9f9f9',
        color: '#222',
    },
});