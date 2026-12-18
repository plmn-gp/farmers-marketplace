import { Pressable as Button, type PressableProps } from 'react-native';

// Keep a release inside its original control, especially beside favorites and tabs.
const retention={top:0,right:0,bottom:0,left:0};
export function Pressable({style,...props}:PressableProps) {
  return <Button pressRetentionOffset={retention} {...props}
    style={state=>[typeof style==='function'?style(state):style,state.pressed&&{opacity:0.65}]}/>;
}
