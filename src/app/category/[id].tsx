import { useLocalSearchParams } from 'expo-router';
import { CatalogScreen } from '@/components/catalog-screen';

export default function Category() {
  const { id } = useLocalSearchParams<{id:string}>();
  return <CatalogScreen key={id} categoryId={id} />;
}
