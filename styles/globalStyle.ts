import { Platform, StyleSheet } from 'react-native';

export const Colors = {
    
}

export const globalStyles = StyleSheet.create({

    container: {
        flex: 1,
        flexGrow: 1,
        backgroundColor: '#F5F5F5',
    },
    headerNavigation: {
        backgroundColor: '#526b93',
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
    button: {
        backgroundColor: '#708cb9ff',
        padding: 10,
        borderRadius: 20,
        width: '35%',
        marginRight: 16,
        borderWidth: 1,
        borderColor: '#526b93',
    },
    buttonBlock: {
        backgroundColor: '#708cb9ff',
        padding: 10,
        borderRadius: 20,
        width: '100%',
        marginRight: 16,
        borderWidth: 1,
        borderColor: '#526b93',
    },
    buttonText: {
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#ffffff',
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
    contentContainer: {
        marginTop: 20,
        backgroundColor: '#ffffff',
        flexDirection: 'row',
        borderRadius: 12, // Slightly more rounded corners
        alignItems: 'center',
        padding: 10,
        // --- Drop Shadow Styles ---
        // For iOS
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.23,
        shadowRadius: 2.62,
        // For Android
        elevation: 4,
    },

    cardBorder:{
        borderWidth: 2,
        borderRadius: 40,
        borderColor: '#526b93',
        padding: 3,
    },
    cardIcon: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#708cb9ff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardIconText: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
    },
    cardContent:{
        padding: 10,
        width: '75%',
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    formContainer: {
        width: '100%',
        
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
    inputCard: {
        marginBottom: 20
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
})