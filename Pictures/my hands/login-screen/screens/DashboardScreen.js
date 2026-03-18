import React, { useState, useEffect, useRef } from 'react';
import { 
  SafeAreaView, 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ScrollView,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState('home');
  const [cleanStartAt, setCleanStartAt] = useState(null);
  const [elapsed, setElapsed] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [profileName, setProfileName] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const timerRef = useRef(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const pad = (num) => String(num ?? 0).padStart(2, '0');

  const formatDate = (value) => {
    if (!value) return '';
    const date = typeof value === 'number' ? new Date(value) : new Date(String(value));
    if (Number.isNaN(date.getTime())) return '';
    const d = pad(date.getDate());
    const m = pad(date.getMonth() + 1);
    const y = date.getFullYear();
    return `${d}.${m}.${y}`;
  };

  const recalcElapsed = (startMs) => {
    if (!startMs) return;
    const now = Date.now();
    const diff = Math.max(0, now - startMs);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    setElapsed({ days, hours, minutes, seconds });
  };

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { getCleanStart, setCleanStart, getSurveyData } = require('../lib/persistence');
        const stored = await getCleanStart();
        const startMs = stored ? new Date(stored).getTime() : Date.now();
        if (!stored) {
          await setCleanStart(new Date(startMs).toISOString());
        }
        if (!mounted) return;
        setCleanStartAt(startMs);
        recalcElapsed(startMs);

        try {
          const survey = await getSurveyData();
          if (mounted && survey?.payload) {
            const name = survey.payload.full_name || survey.payload.fullName;
            if (name) setProfileName(name);
          }
        } catch (e) {}
      } catch (e) {
        if (mounted) {
          const now = Date.now();
          setCleanStartAt(now);
          recalcElapsed(now);
        }
      }
    })();

    return () => {
      mounted = false;
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!cleanStartAt) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    recalcElapsed(cleanStartAt);
    timerRef.current = setInterval(() => recalcElapsed(cleanStartAt), 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [cleanStartAt]);

  const handleRestart = () => {
    Alert.alert('נשברתי?', 'נאתחל את המונה ונצא לדרך מחדש.', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'אפס וממשיך',
        style: 'destructive',
        onPress: async () => {
          const now = Date.now();
          setCleanStartAt(now);
          recalcElapsed(now);
          try {
            const { setCleanStart } = require('../lib/persistence');
            await setCleanStart(new Date(now).toISOString());
          } catch (e) {}
        },
      },
    ]);
  };

  const handleActionPress = (action) => {
    if (action.disabled) {
      Alert.alert('בקרוב', 'משימות ואימון/מדיטציה נוסיף בשלב הבא.');
      return;
    }
    if (typeof action.action === 'function') {
      action.action();
    }
  };

  const quickActions = [
    { id: 1, icon: 'fitness', label: 'אימון ומדיטציה (בקרוב)', emoji: '🧘', color: ['#f59e0b', '#d97706'], disabled: true },
    { id: 2, icon: 'book', label: 'משימות (בקרוב)', emoji: '📝', color: ['#8b5cf6', '#7c3aed'], disabled: true },
    { id: 3, icon: 'refresh', label: 'נשברתי', emoji: '🔄', color: ['#fb923c', '#ea580c'], action: handleRestart },
    { id: 4, icon: 'people', label: 'קהילה', emoji: '🤝', color: ['#10b981', '#059669'], action: () => { setActiveTab('community'); navigation.navigate('Community'); } },
  ];

  return (
    <LinearGradient colors={['#050814', '#090f24', '#0d142e']} style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header removed as requested to eliminate top area */}

          <Animated.View style={[styles.streakCard, { 
            opacity: fadeAnim,
            transform: [{ 
              scale: scaleAnim.interpolate({
                inputRange: [0.95, 1],
                outputRange: [0.9, 1],
              })
            }]
          }]}>
            <LinearGradient
              colors={['rgba(168,85,247,0.25)', 'rgba(99,102,241,0.25)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.streakGradient}
            >
              <View style={styles.orbContainer}>
                <LinearGradient colors={['#eef2ff', '#c4b5fd']} style={styles.orb} />
              </View>
              <Text style={styles.streakTitle}>אתה נקי מפורנו כבר:</Text>
              <View style={styles.streakNumberContainer}>
                <View style={styles.numberWrap}>
                  <View style={styles.numberBadge} />
                  <Text style={styles.streakNumber}>{elapsed.days}</Text>
                </View>
                <Text style={styles.streakDays}>ימים</Text>
              </View>
              <View style={styles.timerRow}>
                <View style={styles.timerBox}>
                  <Text style={styles.timerMono}>{`${pad(elapsed.hours)}:${pad(elapsed.minutes)}:${pad(elapsed.seconds)}`}</Text>
                  <Text style={styles.timerLabel}>שעות : דקות : שניות</Text>
                </View>
              </View>
              <View style={styles.streakMeta}>
                <View style={styles.metaItem}>
                  <Text style={styles.metaValue}>{elapsed.days * 24 + elapsed.hours}</Text>
                  <Text style={styles.metaLabel}>שעות נקיות</Text>
                </View>
                <View style={styles.metaDivider} />
                <View style={styles.metaItem}>
                  <Text style={styles.metaValue}>{elapsed.days * 24 * 60 + elapsed.hours * 60 + elapsed.minutes}</Text>
                  <Text style={styles.metaLabel}>דקות שליטה</Text>
                </View>
                <View style={styles.metaDivider} />
                <View style={styles.metaItem}>
                  <Text style={styles.metaValueSmall}>{cleanStartAt ? formatDate(cleanStartAt) : '--'}</Text>
                  <Text style={styles.metaLabel}>תאריך התחלה</Text>
                </View>
              </View>
              <View style={styles.streakGlowEffect} />
            </LinearGradient>
          </Animated.View>

          <Animated.View style={[styles.quickActionsContainer, { opacity: fadeAnim }]}>
            <View style={styles.quickActionsRow}>
              {quickActions.map((action) => (
                <TouchableOpacity
                  key={action.id}
                  activeOpacity={0.85}
                  onPress={() => handleActionPress(action)}
                  disabled={action.disabled && !action.action}
                  style={[styles.quickActionButton, action.disabled && styles.actionCardDisabled]}
                >
                  <LinearGradient colors={action.color} style={styles.quickActionGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Text style={styles.actionEmojiSmall}>{action.emoji}</Text>
                  </LinearGradient>
                  <Text style={styles.quickActionLabel} numberOfLines={1}>{action.label.replace(' (בקרוב)', '')}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>

          <Animated.View style={[styles.progressSection, { opacity: fadeAnim }]}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>משימות</Text>
              <Text style={styles.progressPercentage}>10%</Text>
            </View>
            <View style={styles.progressBarContainer}>
              <LinearGradient
                colors={['#10b981', '#059669']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressBarFill, { width: '30%' }]}
              />
            </View>
            <Text style={styles.progressLabel}>התקדמות יומית</Text>
          </Animated.View>

          <Animated.View style={[styles.tasksSection, { opacity: fadeAnim }]}>
            <Text style={styles.sectionTitle}>משימות</Text>
            <TouchableOpacity style={styles.taskCard} activeOpacity={1} onPress={() => handleActionPress({ disabled: true })}>
              <LinearGradient
                colors={['rgba(30,41,59,0.9)', 'rgba(15,23,42,0.9)']}
                style={styles.taskGradient}
              >
                <View style={styles.taskRight}>
                  <LinearGradient
                    colors={['#3b82f6', '#2563eb']}
                    style={styles.taskBadge}
                  >
                    <Text style={styles.taskBadgeText}>1</Text>
                  </LinearGradient>
                  <View style={styles.taskContent}>
                    <Text style={styles.taskTitle}>משימות יגיעו בקרוב</Text>
                    <Text style={styles.taskSubtitle}>אימון ומדיטציה נבנה בשלב הבא</Text>
                  </View>
                </View>
                <View style={styles.taskArrow}>
                  <Ionicons name="chevron-back" size={24} color="#a855f7" />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <View style={{ height: 100 }} />
        </ScrollView>

        <View style={styles.navBar}>
          <LinearGradient
            colors={['rgba(30,41,59,0.98)', 'rgba(15,23,42,0.98)']}
            style={styles.navGradient}
          >
            <TouchableOpacity style={styles.navItem} onPress={() => {
              setActiveTab('settings');
              navigation.navigate('Settings');
            }}>
              <View style={[styles.iconContainer, activeTab === 'settings' && styles.activeIconContainer]}>
                <Ionicons 
                  name={activeTab === 'settings' ? 'settings' : 'settings-outline'} 
                  size={26} 
                  color={activeTab === 'settings' ? '#a855f7' : '#94a3b8'} 
                />
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.navItem} onPress={() => {
              setActiveTab('map');
              navigation.navigate('RoadMap');
            }}>
              <View style={[styles.iconContainer, activeTab === 'map' && styles.activeIconContainer]}>
                <Ionicons 
                  name={activeTab === 'map' ? 'map' : 'map-outline'} 
                  size={26} 
                  color={activeTab === 'map' ? '#a855f7' : '#94a3b8'} 
                />
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab('home')}>
              <View style={[styles.iconContainer, activeTab === 'home' && styles.activeIconContainer]}>
                <Ionicons 
                  name={activeTab === 'home' ? 'home' : 'home-outline'} 
                  size={28} 
                  color={activeTab === 'home' ? '#a855f7' : '#94a3b8'} 
                />
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.navItem} onPress={() => {
              setActiveTab('community');
              navigation.navigate('Community');
            }}>
              <View style={[styles.iconContainer, activeTab === 'community' && styles.activeIconContainer]}>
                <Ionicons 
                  name={activeTab === 'community' ? 'people' : 'people-outline'} 
                  size={26} 
                  color={activeTab === 'community' ? '#a855f7' : '#94a3b8'} 
                />
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.navItem} onPress={() => {
              setActiveTab('progress');
              navigation.navigate('Progress');
            }}>
              <View style={[styles.iconContainer, activeTab === 'progress' && styles.activeIconContainer]}>
                <Ionicons 
                  name={activeTab === 'progress' ? 'stats-chart' : 'stats-chart-outline'} 
                  size={26} 
                  color={activeTab === 'progress' ? '#a855f7' : '#94a3b8'} 
                />
              </View>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { paddingTop: 20 },
  header: { paddingHorizontal: 20, marginBottom: 20 },
  imagePlaceholder: {
    width: width - 40,
    height: 200,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  imagePlaceholderGradient: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  imagePlaceholderText: {
    color: '#1e293b',
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  imagePlaceholderSubtext: {
    color: '#475569',
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  streakCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#a855f7',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 15,
  },
  streakGradient: { padding: 32, borderWidth: 2, borderColor: 'rgba(168,85,247,0.4)', position: 'relative' },
  orbContainer: { alignSelf: 'center', marginBottom: 8 },
  orb: {
    width: 120,
    height: 120,
    borderRadius: 60,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)'
  },
  streakIconContainer: { alignSelf: 'center', marginBottom: 16 },
  streakIcon: { fontSize: 64, textAlign: 'center' },
  streakTitle: {
    color: '#e0e7ff',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
    writingDirection: 'rtl',
    opacity: 0.95,
  },
  streakNumberContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline', gap: 12, marginBottom: 12 },
  streakNumber: {
    color: '#ffffff',
    fontFamily: 'Inter_700Bold',
    fontSize: 100,
    textAlign: 'center',
    textShadowColor: 'rgba(168,85,247,0.95)',
    textShadowOffset: { width: 0, height: 8 },
    textShadowRadius: 36,
  },
  streakDays: { color: '#e0e7ff', fontFamily: 'Inter_600SemiBold', fontSize: 30, writingDirection: 'rtl' },
  timerRow: { alignItems: 'center', marginBottom: 20 },
  timerBox: { alignItems: 'center' },
  timerMono: { color: '#ffffff', fontFamily: 'Inter_700Bold', fontSize: 18, letterSpacing: 1, backgroundColor: 'rgba(255,255,255,0.02)', paddingHorizontal: 18, paddingVertical: 8, borderRadius: 10 },
  timerLabel: { color: '#c7d2fe', fontFamily: 'Inter_400Regular', fontSize: 12, writingDirection: 'rtl', marginTop: 6 },

  /* big number badge */
  numberWrap: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  numberBadge: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(124,58,237,0.12)', borderWidth: 2, borderColor: 'rgba(124,58,237,0.18)' , shadowColor: '#7c3aed', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.35, shadowRadius: 30, elevation: 14 },
  streakMeta: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: -32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(17,24,39,0.86)',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(168,85,247,0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  metaItem: { alignItems: 'center' },
  metaLabel: { color: '#cbd5e1', fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 4, writingDirection: 'rtl' },
  metaValue: { color: '#ffffff', fontFamily: 'Inter_700Bold', fontSize: 24 },
  metaValueSmall: { color: '#ffffff', fontFamily: 'Inter_600SemiBold', fontSize: 18 },
  metaDivider: { width: 2, height: 40, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 1 },
  streakGlowEffect: {
    position: 'absolute',
    top: -50,
    left: -50,
    right: -50,
    bottom: -50,
    backgroundColor: 'rgba(168,85,247,0.1)',
    borderRadius: 100,
    opacity: 0.5,
  },
  quickActionsContainer: { paddingHorizontal: 20, marginTop: 40, marginBottom: 8 },
  quickActionsRow: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
  quickActionButton: { alignItems: 'center', width: 80 },
  quickActionGradient: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 8 },
  actionCardDisabled: { opacity: 0.6 },
  actionCardDisabled: { opacity: 0.65 },
  resetActionCard: { borderWidth: 1, borderColor: 'rgba(234,88,12,0.4)' },
  actionGradient: { flex: 1, padding: 20, justifyContent: 'space-between', position: 'relative' },
  actionTop: { gap: 8 },
  actionEmojiSmall: { fontSize: 28 },
  quickActionLabel: { color: '#cbd5e1', fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 8, textAlign: 'center' },
  actionGlow: { position: 'absolute', top: -20, left: -20, right: -20, bottom: -20, opacity: 0.3, borderRadius: 40 },
  progressSection: { paddingHorizontal: 20, marginBottom: 24 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  progressTitle: { color: '#ffffff', fontFamily: 'Inter_700Bold', fontSize: 16, writingDirection: 'rtl' },
  progressPercentage: { color: '#10b981', fontFamily: 'Inter_700Bold', fontSize: 16 },
  progressBarContainer: { height: 12, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10, overflow: 'hidden', marginBottom: 8 },
  progressBarFill: { height: '100%', borderRadius: 10 },
  progressLabel: { color: '#94a3b8', fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center', writingDirection: 'rtl' },
  tasksSection: { paddingHorizontal: 20, marginBottom: 24 },
  sectionTitle: { color: '#ffffff', fontFamily: 'Inter_700Bold', fontSize: 18, marginBottom: 12, writingDirection: 'rtl' },
  taskCard: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#a855f7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  taskGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    borderWidth: 2,
    borderColor: 'rgba(168,85,247,0.2)',
  },
  taskRight: { flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1 },
  taskBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  taskBadgeText: { color: '#ffffff', fontFamily: 'Inter_700Bold', fontSize: 20 },
  taskContent: { flex: 1, gap: 4 },
  taskTitle: { color: '#ffffff', fontFamily: 'Inter_700Bold', fontSize: 16, writingDirection: 'rtl' },
  taskSubtitle: { color: '#a855f7', fontFamily: 'Inter_600SemiBold', fontSize: 13, writingDirection: 'rtl' },
  taskArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(168,85,247,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  navBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  navGradient: { flexDirection: 'row-reverse', paddingVertical: 12, paddingHorizontal: 8, paddingBottom: 20 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  iconContainer: { width: 56, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  activeIconContainer: { backgroundColor: 'rgba(168,85,247,0.15)', borderWidth: 1, borderColor: 'rgba(168,85,247,0.3)' },
});













