import labels from '../localization/en.json';
import { Component, type PropsWithChildren } from 'react';
import { SQLiteProvider } from 'expo-sqlite';
import { Button, Text } from 'react-native-paper';
import { initialize } from './init';

export class DatabaseProvider extends Component<PropsWithChildren, {failed:boolean}> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() {
    if (this.state.failed) return <>
      <Text>{labels.dbError}</Text>
      <Button onPress={()=>this.setState({failed:false})}>{labels.retry}</Button>
    </>;
    return <SQLiteProvider databaseName="garmentscalc.db" onInit={initialize}>{this.props.children}</SQLiteProvider>;
  }
}
