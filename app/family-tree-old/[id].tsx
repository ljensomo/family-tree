import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, TouchableOpacity, Platform, Animated } from 'react-native';
import { Stack } from 'expo-router';

// --- Configuration Constants ---
const NODE_WIDTH = 140;
const NODE_HEIGHT = 60;
const V_GAP = 120; // Vertical gap between generations
const H_GAP = 50;  // Horizontal gap between members

// --- Helper Functions ---
const getNodeCoords = (member) => {
  const x = member.order * (NODE_WIDTH + H_GAP) + H_GAP;
  const y = member.generation * (NODE_HEIGHT + V_GAP) + V_GAP;
  return { x, y, width: NODE_WIDTH, height: NODE_HEIGHT };
};

const getCenter = (node) => ({
  x: node.x + node.width / 2,
  y: node.y + node.height / 2,
});

const getBottomCenter = (node) => ({
  x: node.x + node.width / 2,
  y: node.y + node.height,
});

const getTopCenter = (node) => ({
  x: node.x + node.width / 2,
  y: node.y,
});

// --- FamilyTreeLayout Component ---
const FamilyTreeLayout = ({ data }) => {
  const [processedMembers, setProcessedMembers] = useState({});
  const [treeDimensions, setTreeDimensions] = useState({ width: 0, height: 0 });
  // canvasRef removed
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const infoPanelOpacity = useRef(new Animated.Value(0)).current;
  const infoPanelTranslateY = useRef(new Animated.Value(20)).current;
  const [infoPanelContent, setInfoPanelContent] = useState({ name: '', details: '' });

  // Calculate layout and dimensions
  useEffect(() => {
    const tempMembers = {};
    let maxGen = 0;
    let maxOrder = 0;

    data.forEach(member => {
      const coords = getNodeCoords(member);
      tempMembers[member.id] = { ...member, ...coords };
      maxGen = Math.max(maxGen, member.generation);
      maxOrder = Math.max(maxOrder, member.order);
    });

    setProcessedMembers(tempMembers);

    const treeWidth = (maxOrder + 1) * (NODE_WIDTH + H_GAP) + H_GAP;
    const treeHeight = (maxGen + 1) * (NODE_HEIGHT + V_GAP) + V_GAP;
    setTreeDimensions({ width: treeWidth, height: treeHeight });

  }, [data]);

  // Line drawing logic removed as canvas is no longer used
  useEffect(() => {
    // This useEffect previously handled canvas drawing.
    // Now, it will simply trigger a re-render of node highlights if selection changes.
    // The visual lines are removed as react-native-canvas is no longer used.
  }, [selectedMemberId]);

  const handleNodeClick = (id) => {
    setSelectedMemberId(id);
    
    // Update info panel content
    const member = processedMembers[id];
    if (member) {
      const spouseName = member.spouse ? processedMembers[member.spouse].name : 'None';
      setInfoPanelContent({
        name: member.name,
        details: `Generation: ${member.generation + 1}\nSpouse: ${spouseName}\nChildren: ${member.children ? member.children.length : 0}`
      });

      // Animate info panel in
      Animated.parallel([
        Animated.timing(infoPanelOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(infoPanelTranslateY, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  return (
    <View style={styles.mainContainer}>
      <ScrollView
        horizontal
        contentContainerStyle={{ minWidth: Dimensions.get('window').width }}
        style={styles.scrollViewHorizontal}
      >
        <ScrollView
          contentContainerStyle={{
            width: Math.max(treeDimensions.width, Dimensions.get('window').width),
            height: Math.max(treeDimensions.height, Dimensions.get('window').height - 100),
            position: 'relative',
          }}
        >
          {/* Canvas for lines removed */}

          {/* Family Member Nodes */}
          {Object.values(processedMembers).map(member => (
            <TouchableOpacity
              key={member.id}
              style={[
                styles.node,
                { left: member.x, top: member.y, width: member.width, height: member.height },
                member.gender === 'male' ? styles.nodeMale : styles.nodeFemale,
                selectedMemberId === member.id && styles.highlightPrimary,
                (selectedMemberId && 
                 (processedMembers[selectedMemberId].parents.includes(member.id) ||
                  (member.children && processedMembers[selectedMemberId].children.includes(member.id)) || 
                  (processedMembers[selectedMemberId].spouse === member.id && member.id !== selectedMemberId))) && styles.highlightSecondary
              ]}
              onPress={() => handleNodeClick(member.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.nodeText}>{member.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </ScrollView>

      {/* Info Panel */}
      <Animated.View
        style={[
          styles.infoPanel,
          { opacity: infoPanelOpacity, transform: [{ translateY: infoPanelTranslateY }] }
        ]}
        pointerEvents={selectedMemberId ? 'auto' : 'none'} 
      >
        <Text style={styles.infoName}>{infoPanelContent.name}</Text>
        <Text style={styles.infoDetails}>{infoPanelContent.details}</Text>
      </Animated.View>
    </View>
  );
};

// --- Stylesheet ---
const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    backgroundColor: '#F7F5F2', 
    paddingTop: Platform.OS === 'android' ? 25 : 50, 
  },
  appTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333', 
  },
  mainContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF', 
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    marginHorizontal: 16,
    marginBottom: 16,
    overflow: 'hidden', 
    position: 'relative', 
  },
  scrollViewHorizontal: {
    flex: 1,
  },
  node: {
    position: 'absolute',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    zIndex: 10,
  },
  nodeMale: {
    borderColor: '#4287f5', 
    backgroundColor: '#EBF5FF', 
  },
  nodeFemale: {
    borderColor: '#f54291', 
    backgroundColor: '#FFF0F5', 
  },
  nodeText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    color: '#333',
  },
  highlightPrimary: {
    shadowColor: '#D4AF37', 
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
    transform: [{ scale: 1.05 }],
    borderColor: '#D4AF37',
    zIndex: 20,
  },
  highlightSecondary: {
    shadowColor: '#A9A9A9', 
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 6,
    borderColor: '#A9A9A9',
    zIndex: 15,
  },
  infoPanel: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 15,
    maxWidth: 200,
  },
  infoName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  infoDetails: {
    fontSize: 14,
    color: '#666',
  },
});

// --- Sample Family Data ---
const sampleFamilyData = [
  { id: 'john', name: 'John Doe', gender: 'male', parents: [], children: ['alice', 'bob'], spouse: 'jane', generation: 0, order: 0 },
  { id: 'jane', name: 'Jane Doe', gender: 'female', parents: [], children: ['alice', 'bob'], spouse: 'john', generation: 0, order: 1 },
  { id: 'alice', name: 'Alice Doe', gender: 'female', parents: ['john', 'jane'], children: ['charlie'], spouse: 'mark', generation: 1, order: 0 },
  { id: 'bob', name: 'Bob Doe', gender: 'male', parents: ['john', 'jane'], children: [], spouse: null, generation: 1, order: 2 },
  { id: 'mark', name: 'Mark Smith', gender: 'male', parents: [], children: ['charlie'], spouse: 'alice', generation: 1, order: 1 },
  { id: 'charlie', name: 'Charlie Doe-Smith', gender: 'male', parents: ['alice', 'mark'], children: [], spouse: null, generation: 2, order: 0 },
  { id: 'david', name: 'David Lee', gender: 'male', parents: [], children: ['eve'], spouse: 'susan', generation: 0, order: 3 },
  { id: 'susan', name: 'Susan Lee', gender: 'female', parents: [], children: ['eve'], spouse: 'david', generation: 0, order: 4 },
  { id: 'eve', name: 'Eve Lee', gender: 'female', parents: ['david', 'susan'], children: [], spouse: null, generation: 1, order: 3 },
];

// --- App Component (for demonstration) ---
export default function App() {
  return (
    <>
    <Stack.Screen
      options={{
          headerShown: false,
      }}
    />
    <View style={styles.appContainer}>
      <Text style={styles.appTitle}>Family Lineage</Text>
      <Text style={[styles.appTitle, {fontSize: 16, fontWeight: 'normal', marginBottom: 10}]}>Click on a family member to explore their relationships.</Text>
      <FamilyTreeLayout data={sampleFamilyData} />
    </View>
    </>
  );
}
