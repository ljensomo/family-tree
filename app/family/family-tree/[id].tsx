import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const Member = ({ name, role, imageUrl }) => (
  <div className="member">
    <img 
      src={imageUrl} 
      alt={name} 
      className="member-avatar"
      onError={(e) => { 
        e.target.onerror = null; 
        const initial = name.charAt(0) || '?';
        e.target.src = `https://placehold.co/64x64/e2e8f0/64748b?text=${initial}`;
      }}
    />
    <div className="member-name">{name}</div>
    <div className="member-role">{role}</div>
  </div>
);
const TreeNode = ({ member, children }) => (
  <li>
    {member}
    {children && <ul>{children}</ul>}
  </li>
);

export default function FamilyTreeScreen() {
    const router = useRouter();
    const handleBackPress = () => {
        router.back();
    }

    // Create refs to get direct access to the DOM elements
  const scrollContainerRef = useRef(null);
  const treeRef = useRef(null);

  // This effect runs once after the component mounts to center the tree.
  useEffect(() => {
    if (scrollContainerRef.current && treeRef.current) {
      const containerWidth = scrollContainerRef.current.offsetWidth;
      const treeWidth = treeRef.current.offsetWidth;

      // We only need to scroll if the tree is wider than its container
      if (treeWidth > containerWidth) {
        // Calculate the scroll position to center the tree
        const scrollLeft = (treeWidth - containerWidth) / 2;
        // Set the scroll position
        scrollContainerRef.current.scrollLeft = scrollLeft;
      }
    }
  }, []); // The empty array ensures this effect runs only once


    return (
        <>
        <style>{`
        :root {
          --border-color: #e2e8f0;
          --text-primary: #1e293b;
          --text-secondary: #64748b;
          --accent-color: #3b82f6;
          --bg-light: #f8fafc;
          --bg-white: #ffffff;
        }
        body {
          font-family: 'Inter', sans-serif;
          background-color: var(--bg-light);
          margin: 0;
        }
        .app-container {
            max-width: 1200px;
            margin: 0 auto;
        }
        .app-title {
            font-size: 1.5rem;
            font-weight: 700;
            text-align: center;
            color: var(--text-primary);
            margin-bottom: 1rem;
        }
        .scroll-container {
            width: 100%;
            height: calc(100vh - 80px); /* Fill screen height minus title */
            overflow: auto; /* Enable scrolling */
            border: 1px solid var(--border-color);
            border-radius: 0;
            background-color: var(--bg-white);
            -webkit-overflow-scrolling: touch; /* Smooth scrolling on iOS */
        }
        .tree {
            display: inline-block; /* Allows the tree to expand horizontally */
            
            min-width: 100%;
            text-align: center;
        }
        .tree ul {
            position: relative;
            padding-top: 1.5rem;
            display: flex;
            justify-content: center;
        }
        .tree li {
            display: flex;
            flex-direction: column;
            align-items: center;
            position: relative;
            padding: 0.8rem 0.2rem;
        }
        .member {
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            width: 90px;
            padding: 0.4rem;
            background-color: var(--bg-white);
            border: 1px solid var(--border-color);
            border-radius: 0.5rem;
            box-shadow: 0 2px 4px rgba(0,0,0,0.08);
            position: relative;
            z-index: 1;
        }
        .member-avatar {
            width: 48px;
            height: 48px;
            border-radius: 9999px;
            object-fit: cover;
            border: 2px solid var(--bg-white);
            box-shadow: 0 0 0 2px var(--accent-color);
        }
        .member-name {
            margin-top: 0.4rem;
            font-weight: 600;
            font-size: 0.8rem;
            color: var(--text-primary);
        }
        .member-role {
            font-size: 0.7rem;
            color: var(--text-secondary);
        }
        /* Connecting lines using pseudo-elements */
        .tree li::before, .tree li::after {
            content: '';
            position: absolute;
            top: 0;
            right: 50%;
            width: 50%;
            height: 1.5rem;
            border-top: 2px solid var(--border-color);
        }
        .tree li::after {
            right: auto;
            left: 50%;
            border-left: 2px solid var(--border-color);
        }
        .tree li:only-child::after, .tree li:only-child::before {
            display: none;
        }
        .tree li:first-child::before, .tree li:last-child::after {
            border: 0 none;
        }
        .tree li:last-child::before {
            border-right: 2px solid var(--border-color);
            border-top-right-radius: 0.5rem;
        }
        .tree li:first-child::after {
            border-top-left-radius: 0.5rem;
        }
        .tree ul ul::before {
            content: '';
            position: absolute;
            top: 0;
            left: 50%;
            width: 0;
            height: 1.5rem;
            border-left: 2px solid var(--border-color);
        }
        /* Styles for larger screens */
        @media (min-width: 768px) {
            .app-title {
                font-size: 2.25rem;
                margin-bottom: 2rem;
            }
            .scroll-container {
                border-radius: 0.75rem;
                height: 80vh;
            }
            .tree { padding: 2rem; }
            .tree li { padding: 1rem 0.5rem; }
            .member { width: 110px; padding: 0.5rem; }
            .member-avatar { width: 56px; height: 56px; }
            .member-name { font-size: 0.875rem; }
            .member-role { font-size: 0.75rem; }
        }
      `}
       </style>
       <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet" />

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
                    <Text style={{fontSize: 20, fontWeight: 'bold'}}>Doe Family Tree</Text>
                    <Text style={{fontWeight: 'light', color: '#666'}}>
                        Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
                    </Text>
                </View>
                <ScrollView>
                    <div className="scroll-container">
          <div className="tree">
            <ul>
              <TreeNode 
                member={<Member name="Eleanor" role="Grandmother" imageUrl="https://placehold.co/64x64/a78bfa/ffffff?text=GM" />}
              >
                <TreeNode 
                  member={<Member name="James" role="Father" imageUrl="https://placehold.co/64x64/3b82f6/ffffff?text=D" />}
                >
                  <TreeNode member={<Member name="Alex" role="Me" imageUrl="https://placehold.co/64x64/f472b6/ffffff?text=Me" />} />
                  <TreeNode member={<Member name="Chloe" role="Sister" imageUrl="https://placehold.co/64x64/10b981/ffffff?text=S" />} />
                </TreeNode>
                <TreeNode 
                  member={<Member name="Sarah" role="Aunt" imageUrl="https://placehold.co/64x64/f97316/ffffff?text=A" />}
                >
                  <TreeNode member={<Member name="David" role="Cousin" imageUrl="https://placehold.co/64x64/facc15/ffffff?text=C" />} />
                  <TreeNode member={<Member name="Emily" role="Cousin" imageUrl="https://placehold.co/64x64/ec4899/ffffff?text=C" />} />
                  <TreeNode member={<Member name="Michael" role="Cousin" imageUrl="https://placehold.co/64x64/84cc16/ffffff?text=C" />} />
                </TreeNode>
                <TreeNode 
                  member={<Member name="Robert" role="Uncle" imageUrl="https://placehold.co/64x64/22d3ee/ffffff?text=U" />}
                >
                  <TreeNode member={<Member name="Olivia" role="Cousin" imageUrl="https://placehold.co/64x64/fbbf24/ffffff?text=C" />} />
                </TreeNode>
              </TreeNode>
            </ul>
          </div>
        </div>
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
    familyTreeContainer: {
        
    },
    coupleContainer:{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    siblingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        gap: 30
    }
});