import { useState, useEffect, useRef, useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  Vibration,
  Platform,
} from 'react-native';
import { Audio } from 'expo-av';

// Game screens
type Screen = 'start' | 'game' | 'result';

// Player types
type Player = 1 | 2;

export default function App() {
  const [screen, setScreen] = useState<Screen>('start');
  const [currentPlayer, setCurrentPlayer] = useState<Player>(1);
  const [loser, setLoser] = useState<Player | null>(null);
  const [turnCount, setTurnCount] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const soundRef = useRef<Audio.Sound | null>(null);

  // Random threshold - increases over time to make the game eventually end
  // Starts at 5% chance, increases by 3% each turn
  const getHitProbability = useCallback(() => {
    const baseProbability = 0.05;
    const increasePerTurn = 0.03;
    return Math.min(baseProbability + turnCount * increasePerTurn, 0.5);
  }, [turnCount]);

  // Load sound effect
  useEffect(() => {
    const loadSound = async () => {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
        });
      } catch (error) {
        console.log('Audio mode error:', error);
      }
    };
    loadSound();

    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  // Play moan sound
  const playMoanSound = async () => {
    try {
      // Using a simple beep/tone as placeholder
      // In production, replace with actual sound file
      const { sound } = await Audio.Sound.createAsync(
        // Using expo-av's built-in test sound capability
        // Replace this with your actual moan sound file:
        // require('./assets/moan.mp3')
        { uri: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3' }
      );
      soundRef.current = sound;
      await sound.playAsync();

      // Vibrate for extra effect
      if (Platform.OS !== 'web') {
        Vibration.vibrate([0, 200, 100, 200]);
      }
    } catch (error) {
      console.log('Sound play error:', error);
      // Still vibrate even if sound fails
      if (Platform.OS !== 'web') {
        Vibration.vibrate([0, 200, 100, 200]);
      }
    }
  };

  // Handle button tap
  const handleTap = async () => {
    if (isProcessing) return;
    setIsProcessing(true);

    const probability = getHitProbability();
    const isHit = Math.random() < probability;

    if (isHit) {
      // BOOM! This player loses
      await playMoanSound();
      setLoser(currentPlayer);

      // Small delay to let sound play before showing result
      setTimeout(() => {
        setScreen('result');
        setIsProcessing(false);
      }, 500);
    } else {
      // Safe! Switch to next player
      setTurnCount((prev) => prev + 1);
      setCurrentPlayer(currentPlayer === 1 ? 2 : 1);
      setIsProcessing(false);
    }
  };

  // Reset game
  const resetGame = () => {
    setCurrentPlayer(1);
    setLoser(null);
    setTurnCount(0);
    setIsProcessing(false);
  };

  // Start new game
  const startGame = () => {
    resetGame();
    setScreen('game');
  };

  // Go back to start screen
  const goToStart = () => {
    resetGame();
    setScreen('start');
  };

  // Render start screen
  const renderStartScreen = () => (
    <View style={styles.screenContainer}>
      <Text style={styles.title}>喘いだら負け</Text>
      <Text style={styles.subtitle}>Aegi Battle</Text>

      <View style={styles.rulesContainer}>
        <Text style={styles.rulesTitle}>遊び方</Text>
        <Text style={styles.rulesText}>1. 2人で交互にボタンをタップ</Text>
        <Text style={styles.rulesText}>2. ランダムで「あの声」が鳴る</Text>
        <Text style={styles.rulesText}>3. 鳴らした人が負け！</Text>
      </View>

      <TouchableOpacity
        style={styles.startButton}
        onPress={startGame}
        activeOpacity={0.8}
      >
        <Text style={styles.startButtonText}>ゲーム開始</Text>
      </TouchableOpacity>
    </View>
  );

  // Render game screen
  const renderGameScreen = () => (
    <View style={styles.screenContainer}>
      <View style={styles.playerIndicator}>
        <Text style={styles.turnText}>ターン {turnCount + 1}</Text>
        <Text
          style={[
            styles.playerText,
            currentPlayer === 1 ? styles.player1Color : styles.player2Color,
          ]}
        >
          プレイヤー {currentPlayer}
        </Text>
        <Text style={styles.playerSubtext}>の番</Text>
      </View>

      <TouchableOpacity
        style={[
          styles.tapButton,
          currentPlayer === 1 ? styles.player1Button : styles.player2Button,
          isProcessing && styles.buttonDisabled,
        ]}
        onPress={handleTap}
        disabled={isProcessing}
        activeOpacity={0.7}
      >
        <Text style={styles.tapButtonText}>
          {isProcessing ? '...' : 'タップ！'}
        </Text>
      </TouchableOpacity>

      <View style={styles.dangerIndicator}>
        <Text style={styles.dangerText}>危険度</Text>
        <View style={styles.dangerBar}>
          <View
            style={[
              styles.dangerFill,
              { width: `${Math.min(getHitProbability() * 200, 100)}%` },
            ]}
          />
        </View>
      </View>
    </View>
  );

  // Render result screen
  const renderResultScreen = () => (
    <View style={styles.screenContainer}>
      <Text style={styles.resultTitle}>GAME OVER</Text>

      <View style={styles.loserContainer}>
        <Text
          style={[
            styles.loserText,
            loser === 1 ? styles.player1Color : styles.player2Color,
          ]}
        >
          プレイヤー {loser}
        </Text>
        <Text style={styles.loseMessage}>の負け！</Text>
        <Text style={styles.shameText}>あえいでしまった...</Text>
      </View>

      <View style={styles.resultButtons}>
        <TouchableOpacity
          style={styles.replayButton}
          onPress={startGame}
          activeOpacity={0.8}
        >
          <Text style={styles.replayButtonText}>もう一度</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.homeButton}
          onPress={goToStart}
          activeOpacity={0.8}
        >
          <Text style={styles.homeButtonText}>タイトルへ</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      {screen === 'start' && renderStartScreen()}
      {screen === 'game' && renderGameScreen()}
      {screen === 'result' && renderResultScreen()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  screenContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  // Start Screen
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#ff6b6b',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 24,
    color: '#feca57',
    marginBottom: 40,
  },
  rulesContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 24,
    marginBottom: 40,
    width: '100%',
    maxWidth: 300,
  },
  rulesTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
    textAlign: 'center',
  },
  rulesText: {
    fontSize: 16,
    color: '#ddd',
    marginBottom: 8,
    lineHeight: 24,
  },
  startButton: {
    backgroundColor: '#ff6b6b',
    paddingHorizontal: 60,
    paddingVertical: 20,
    borderRadius: 30,
    elevation: 5,
    shadowColor: '#ff6b6b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  startButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  // Game Screen
  playerIndicator: {
    alignItems: 'center',
    marginBottom: 60,
  },
  turnText: {
    fontSize: 18,
    color: '#888',
    marginBottom: 10,
  },
  playerText: {
    fontSize: 42,
    fontWeight: 'bold',
  },
  playerSubtext: {
    fontSize: 24,
    color: '#fff',
    marginTop: 5,
  },
  player1Color: {
    color: '#ff6b6b',
  },
  player2Color: {
    color: '#4ecdc4',
  },
  tapButton: {
    width: 200,
    height: 200,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  player1Button: {
    backgroundColor: '#ff6b6b',
    shadowColor: '#ff6b6b',
  },
  player2Button: {
    backgroundColor: '#4ecdc4',
    shadowColor: '#4ecdc4',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  tapButtonText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  dangerIndicator: {
    marginTop: 60,
    alignItems: 'center',
    width: '80%',
  },
  dangerText: {
    fontSize: 16,
    color: '#ff6b6b',
    marginBottom: 10,
  },
  dangerBar: {
    width: '100%',
    height: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 5,
    overflow: 'hidden',
  },
  dangerFill: {
    height: '100%',
    backgroundColor: '#ff6b6b',
    borderRadius: 5,
  },
  // Result Screen
  resultTitle: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#feca57',
    marginBottom: 40,
  },
  loserContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  loserText: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  loseMessage: {
    fontSize: 32,
    color: '#fff',
    marginTop: 10,
  },
  shameText: {
    fontSize: 20,
    color: '#ff6b6b',
    marginTop: 20,
    fontStyle: 'italic',
  },
  resultButtons: {
    gap: 16,
  },
  replayButton: {
    backgroundColor: '#4ecdc4',
    paddingHorizontal: 50,
    paddingVertical: 16,
    borderRadius: 25,
    marginBottom: 12,
  },
  replayButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  homeButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 50,
    paddingVertical: 16,
    borderRadius: 25,
  },
  homeButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
});
