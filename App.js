import React, { useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  TextInput,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

const DAY_TYPES = [
  { key: 'weekday', label: 'Weekday', factor: 0.5 },
  { key: 'weekend', label: 'Weekend', factor: 1 },
  { key: 'holiday', label: 'Holiday', factor: 1.5 },
];

const TASK_TYPES = ['Homework', 'Chore'];

const starterTasks = [
  {
    id: 'math-practice',
    title: 'Math homework: fractions',
    type: 'Homework',
    minutes: 25,
    due: 'Today',
    completed: false,
  },
  {
    id: 'room-clean',
    title: 'Clean bedroom and organize desk',
    type: 'Chore',
    minutes: 15,
    due: 'Today',
    completed: false,
  },
  {
    id: 'science-review',
    title: 'Science notes review',
    type: 'Homework',
    minutes: 20,
    due: 'Tomorrow',
    completed: false,
  },
];

export default function App() {
  const [portal, setPortal] = useState('kid');
  const [dayType, setDayType] = useState('weekday');
  const [tasks, setTasks] = useState(starterTasks);
  const [history, setHistory] = useState([]);
  const [balance, setBalance] = useState(30);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskMinutes, setNewTaskMinutes] = useState('15');
  const [newTaskType, setNewTaskType] = useState('Chore');

  const factor = useMemo(
    () => DAY_TYPES.find((day) => day.key === dayType)?.factor ?? 1,
    [dayType],
  );

  const completedCount = useMemo(
    () => history.length,
    [history],
  );

  const remainingTasks = useMemo(
    () => tasks.filter((task) => !task.completed),
    [tasks],
  );

  const handleCompleteTask = (taskId) => {
    const target = tasks.find((task) => task.id === taskId);
    if (!target || target.completed) return;

    const earned = Math.round(target.minutes * factor);
    const finishedAt = new Date();

    setTasks((current) =>
      current.map((task) =>
        task.id === taskId ? { ...task, completed: true, finishedAt } : task,
      ),
    );
    setBalance((current) => current + earned);
    setHistory((current) => [
      { ...target, earned, finishedAt, dayType },
      ...current,
    ]);
  };

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;

    const minutesValue = Number.parseInt(newTaskMinutes, 10);
    const safeMinutes = Number.isNaN(minutesValue) ? 10 : Math.max(5, minutesValue);

    const newTask = {
      id: `${newTaskType}-${Date.now()}`,
      title: newTaskTitle.trim(),
      type: newTaskType,
      minutes: safeMinutes,
      due: 'Today',
      completed: false,
    };

    setTasks((current) => [newTask, ...current]);
    setNewTaskTitle('');
    setNewTaskMinutes('15');
  };

  const renderTask = ({ item }) => (
    <TaskCard
      task={item}
      onComplete={() => handleCompleteTask(item.id)}
      disabled={item.completed}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>Kid Schedule + Gametime</Text>
        <PortalSwitch portal={portal} onChange={setPortal} />
      </View>

      <View style={styles.badgesRow}>
        {DAY_TYPES.map((day) => (
          <Pressable
            key={day.key}
            style={[
              styles.badge,
              dayType === day.key && styles.badgeActive,
            ]}
            onPress={() => setDayType(day.key)}
          >
            <Text
              style={[
                styles.badgeLabel,
                dayType === day.key && styles.badgeLabelActive,
              ]}
            >
              {day.label} · x{day.factor}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody}>
        {portal === 'kid' ? (
          <KidPortal
            remainingTasks={remainingTasks}
            balance={balance}
            onCompleteTask={handleCompleteTask}
            renderTask={renderTask}
            history={history}
          />
        ) : (
          <ParentPortal
            balance={balance}
            factor={factor}
            dayType={dayType}
            onAddTask={handleAddTask}
            setNewTaskMinutes={setNewTaskMinutes}
            setNewTaskTitle={setNewTaskTitle}
            setNewTaskType={setNewTaskType}
            newTaskMinutes={newTaskMinutes}
            newTaskTitle={newTaskTitle}
            newTaskType={newTaskType}
            tasks={tasks}
            completedCount={completedCount}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const PortalSwitch = ({ portal, onChange }) => {
  return (
    <View style={styles.switchRow}>
      {['kid', 'parent'].map((key) => (
        <Pressable
          key={key}
          style={[styles.switchPill, portal === key && styles.switchPillActive]}
          onPress={() => onChange(key)}
        >
          <Text
            style={[styles.switchText, portal === key && styles.switchTextActive]}
          >
            {key === 'kid' ? 'Kid portal' : 'Parent portal'}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};

const KidPortal = ({ remainingTasks, balance, onCompleteTask, renderTask, history }) => {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Today&apos;s tasks</Text>
      {remainingTasks.length === 0 ? (
        <Text style={styles.emptyText}>All done! Ask for new missions.</Text>
      ) : (
        <FlatList
          data={remainingTasks}
          renderItem={(item) =>
            renderTask({ ...item, onCompleteTask, disabled: false })
          }
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      <View style={[styles.infoCard, styles.gametimeCard]}>
        <Text style={styles.infoLabel}>Available gametime</Text>
        <Text style={styles.gametimeValue}>{formatMinutes(balance)}</Text>
        <Text style={styles.infoSubtle}>
          Finish tasks to earn more — weekday factor 0.5, weekend 1, holiday 1.5.
        </Text>
      </View>

      <View style={styles.historyBlock}>
        <Text style={styles.sectionTitle}>Latest wins</Text>
        {history.length === 0 ? (
          <Text style={styles.emptyText}>Finish a task to see it here.</Text>
        ) : (
          history.map((entry) => (
            <View style={styles.historyRow} key={entry.id + entry.finishedAt}>
              <View>
                <Text style={styles.historyTitle}>{entry.title}</Text>
                <Text style={styles.historyMeta}>
                  {entry.type} · {formatMinutes(entry.minutes)} · {entry.dayType}
                </Text>
              </View>
              <Text style={styles.historyEarned}>+{formatMinutes(entry.earned)}</Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
};

const ParentPortal = ({
  balance,
  factor,
  dayType,
  onAddTask,
  setNewTaskMinutes,
  setNewTaskTitle,
  setNewTaskType,
  newTaskMinutes,
  newTaskTitle,
  newTaskType,
  tasks,
  completedCount,
}) => {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Parent dashboard</Text>
      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Gametime bank</Text>
        <Text style={styles.gametimeValue}>{formatMinutes(balance)}</Text>
        <Text style={styles.infoSubtle}>
          Current factor {factor} ({dayType}). Adjust the day type above to change earnings.
        </Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Task overview</Text>
        <Text style={styles.infoRow}>
          Remaining: {tasks.filter((task) => !task.completed).length}
        </Text>
        <Text style={styles.infoRow}>Completed: {completedCount}</Text>
        <Text style={styles.infoSubtle}>
          Homework and chores share the same gametime bank to keep rewards consistent.
        </Text>
      </View>

      <View style={styles.formBlock}>
        <Text style={styles.sectionTitle}>Add a task</Text>
        <TextInput
          placeholder="Task title"
          value={newTaskTitle}
          onChangeText={setNewTaskTitle}
          style={styles.input}
        />
        <TextInput
          placeholder="Reward minutes"
          value={newTaskMinutes}
          onChangeText={setNewTaskMinutes}
          keyboardType="numeric"
          style={styles.input}
        />
        <View style={styles.switchRow}>
          {TASK_TYPES.map((type) => (
            <Pressable
              key={type}
              style={[
                styles.switchPill,
                newTaskType === type && styles.switchPillActive,
              ]}
              onPress={() => setNewTaskType(type)}
            >
              <Text
                style={[
                  styles.switchText,
                  newTaskType === type && styles.switchTextActive,
                ]}
              >
                {type}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable style={styles.primaryButton} onPress={onAddTask}>
          <Text style={styles.primaryButtonText}>Save task</Text>
        </Pressable>
      </View>

      <View style={styles.historyBlock}>
        <Text style={styles.sectionTitle}>All tasks</Text>
        {tasks.map((task) => (
          <View style={styles.historyRow} key={task.id}>
            <View>
              <Text style={styles.historyTitle}>{task.title}</Text>
              <Text style={styles.historyMeta}>
                {task.type} · {formatMinutes(task.minutes)} · {task.due}
              </Text>
            </View>
            <Text
              style={[
                styles.statusPill,
                task.completed ? styles.statusDone : styles.statusOpen,
              ]}
            >
              {task.completed ? 'Done' : 'Open'}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const TaskCard = ({ task, onComplete, disabled }) => {
  return (
    <View style={styles.taskCard}>
      <View style={{ flex: 1 }}>
        <Text style={styles.taskTitle}>{task.title}</Text>
        <Text style={styles.taskMeta}>
          {task.type} · {task.due} · {formatMinutes(task.minutes)} reward
        </Text>
      </View>
      <Pressable
        style={[styles.primaryButton, disabled && styles.primaryButtonDisabled]}
        onPress={onComplete}
        disabled={disabled}
      >
        <Text style={styles.primaryButtonText}>
          {disabled ? 'Completed' : 'Complete'}
        </Text>
      </Pressable>
    </View>
  );
};

const formatMinutes = (minutes) => `${minutes} min`;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b182d',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 12,
    backgroundColor: '#0e1f38',
  },
  title: {
    color: 'white',
    fontSize: 22,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  switchPill: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  switchPillActive: {
    backgroundColor: '#4e8bed',
  },
  switchText: {
    color: '#d6e3ff',
    fontWeight: '600',
  },
  switchTextActive: {
    color: '#0b182d',
  },
  badgesRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  badge: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  badgeActive: {
    backgroundColor: '#f2c14f',
  },
  badgeLabel: {
    color: '#d6e3ff',
    fontWeight: '600',
  },
  badgeLabelActive: {
    color: '#0b182d',
  },
  scrollBody: {
    padding: 20,
    gap: 16,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0b182d',
    marginBottom: 4,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0e1f38',
  },
  taskMeta: {
    color: '#3f4d5f',
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: '#4e8bed',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryButtonDisabled: {
    backgroundColor: '#9dbaf3',
  },
  primaryButtonText: {
    color: 'white',
    fontWeight: '700',
  },
  infoCard: {
    backgroundColor: '#f6f8fd',
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  infoLabel: {
    color: '#0e1f38',
    fontWeight: '700',
  },
  infoRow: {
    color: '#2d3a4d',
    fontWeight: '600',
  },
  infoSubtle: {
    color: '#55657a',
    fontSize: 12,
  },
  gametimeCard: {
    alignItems: 'flex-start',
  },
  gametimeValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0b182d',
  },
  historyBlock: {
    gap: 8,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f6f8fd',
    borderRadius: 12,
    padding: 12,
  },
  historyTitle: {
    color: '#0e1f38',
    fontWeight: '700',
  },
  historyMeta: {
    color: '#55657a',
    marginTop: 2,
  },
  historyEarned: {
    color: '#2e8b57',
    fontWeight: '800',
  },
  separator: {
    height: 10,
  },
  emptyText: {
    color: '#55657a',
  },
  formBlock: {
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d2dae6',
    borderRadius: 10,
    padding: 12,
    backgroundColor: 'white',
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    fontWeight: '700',
  },
  statusOpen: {
    color: '#1d2a44',
    backgroundColor: '#e8eefb',
  },
  statusDone: {
    color: '#155724',
    backgroundColor: '#d4edda',
  },
});

