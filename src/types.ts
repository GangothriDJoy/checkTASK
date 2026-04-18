export interface CheckItem {
  id: string;
  title: string;
  completed: boolean;
  children?: CheckItem[];
  level: number; // 0 for module, 1 for topic, 2 for subtopic
}
