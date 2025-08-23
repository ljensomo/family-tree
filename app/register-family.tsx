import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { globalStyles } from '@/styles/globalStyle';

export default function RegisterFamilyScreen() {

    const [familyName, setFamilyName] = useState('');
    const [description, setDescription] = useState('');
    const router = useRouter();
    const handleBackPress = () => {
        router.back();
    }
    const handleCancelPress = () => {
        router.push('/');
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
                <TouchableOpacity onPress={handleBackPress}>
                    <Image source={require('@/assets/images/back-icon.png')} style={{width:30, height: 30, justifyContent: 'center', alignItems: 'center'}}/>
                </TouchableOpacity>
                <View style={globalStyles.headerProfile}>
                    <Image source={require('@/assets/images/user-icon.png')} style={globalStyles.profile}/>
                </View>
            </View>
            {/* Header Navigation End */}
            {/* Content */}
            <View style={globalStyles.content}>
                <Text style={globalStyles.contentTitle}>Register New Family</Text>
                <View style={globalStyles.formContainer}>
                    <View style={globalStyles.inputCard}>
                        <TextInput style={globalStyles.input} placeholder="Family Name" value={familyName} onChangeText={setFamilyName} placeholderTextColor="#888" />
                    </View>
                    <View style={globalStyles.inputCard}>
                        <TextInput style={globalStyles.input} placeholder="Description" value={description} onChangeText={setDescription} placeholderTextColor="#888" />
                    </View>
                    <TouchableOpacity style={globalStyles.buttonBlock} onPress={() => {}}>
                        <Text style={globalStyles.buttonText}>Register</Text>
                    </TouchableOpacity>
                </View>
            </View>
            {/* Content End */}
        </SafeAreaView>
        </>
    );
}
