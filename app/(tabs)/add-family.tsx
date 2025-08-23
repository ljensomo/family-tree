import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet } from 'react-native';
import React, { useState } from 'react';
import { View, Text, TextInput, Button, SafeAreaView, KeyboardAvoidingView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
export default function AddFamilyScreen() {
    const [familyName, setFamilyName] = useState('');
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const router = useRouter();

    const handleRegister = () => {
        // Handle registration logic here
    };

    const handleBack = () => {
        router.replace('/'); // Navigates to home page
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                    <Text style={styles.title}>Register New Family</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Family Name"
                        value={familyName}
                        onChangeText={setFamilyName}
                        placeholderTextColor="#888"
                    />
                    <TextInput
                        style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
                        placeholder="Description"
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        placeholderTextColor="#888"
                    />
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                        <View style={[styles.buttonContainer, { flex: 1, marginRight: 5 }]}>
                            <Pressable style={[styles.button, {backgroundColor: "#888"}]} onPress={handleBack}>
                                <Text style={{ color: '#fff', fontWeight: 'bold', textAlign: 'center' }}>Back</Text>
                            </Pressable>
                        </View>
                        <View style={[styles.buttonContainer, { flex: 1, marginLeft: 5 }]}>
                            <Pressable style={styles.button} onPress={handleRegister}>
                                <Text style={{ color: '#fff', fontWeight: 'bold', textAlign: 'center' }}>Register Family</Text>
                            </Pressable>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 20,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 26,
        fontWeight: '700',
        marginBottom: 28,
        color: '#222',
        textAlign: 'center',
    },
    input: {
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 10,
        padding: 14,
        marginBottom: 18,
        fontSize: 16,
        backgroundColor: '#f9f9f9',
        color: '#222',
    },
    buttonContainer: {
        marginTop: 10,
        borderRadius: 10,
        overflow: 'hidden',
    },
    button:{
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