export interface FileInfo {
  name: string;
  path: string;
  isDirectory: boolean;
  size?: number;
  updatedAt: number;
}

export interface WorkspaceFilesResponse {
  currentPath: string;
  parentPath: string;
  files: FileInfo[];
}
