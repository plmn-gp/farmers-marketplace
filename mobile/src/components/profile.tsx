import { ScrollView, Text } from 'react-native';
import { text } from '../theme';
import { AccountPanel } from './account';
import { TeamPanel } from './team';
export function ProfileTab() {
  return <ScrollView contentContainerStyle={{ padding: 16 }}><Text accessibilityRole="header" style={text.screen}>Профил</Text><AccountPanel/><TeamPanel/></ScrollView>;
}
