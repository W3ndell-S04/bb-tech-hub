export interface Topic {
  id: string;
  titulo: string;
  link: string;
}

export interface Subject {
  materia: string;
  topicos: Topic[];
}

export interface EditalData {
  [category: string]: Subject[];
}

export interface StudyStats {
  [subject: string]: number; // hours (decimal)
}

export interface BackupData {
  exportedAt: string;
  version: string;
  stats: StudyStats;
  progress: { [topicId: string]: boolean };
}
