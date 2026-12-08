import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Binary,
  ChevronDown,
  ChevronRight,
  Ellipsis,
  Eye,
  FileCode,
  FileDiff,
  FileSymlink,
  FileText,
  FileQuestion,
  Folder,
  FolderOpen,
  FolderSymlink,
  FolderTree,
  GitBranch,
  Image,
  Link,
  List,
  X,
} from "@lucide/icons";
import {
  LucideIcon,
} from "@minke/harness-overlay/client/tabs/components/LucideIcon.ts";
import { loadFileIconCatalog } from "./client-chunks.ts";
import type { LoadedFileIcon } from "./file-icon-loader.ts";

type IconProps = { readonly size?: number };
type NamedIconProps = IconProps & {
  readonly name?: string;
};
type DirectoryIconProps = NamedIconProps & {
  readonly expanded?: boolean;
};

type FileIconCatalog = Awaited<ReturnType<typeof loadFileIconCatalog>>;
const FileIconContext = createContext<FileIconCatalog | undefined>(undefined);
let loadedCatalog: FileIconCatalog | undefined;

export function FileIconProvider({ active, children }: {
  readonly active: boolean;
  readonly children: ReactNode;
}): ReactNode {
  const [catalog, setCatalog] = useState(() => loadedCatalog);
  useEffect(() => {
    if (!active || catalog !== undefined) return;
    let cancelled = false;
    void loadFileIconCatalog().then(icons => {
      loadedCatalog = icons;
      if (!cancelled) setCatalog(icons);
    }, () => {
      // Keep the generic icons available if the chunk cannot load.
    });
    return () => { cancelled = true; };
  }, [active, catalog]);
  return <FileIconContext.Provider value={catalog}>{children}</FileIconContext.Provider>;
}

function VscodeIcon(props: {
  readonly icon: LoadedFileIcon;
  readonly size?: number;
}): ReactNode {
  const size = props.size ?? 16;
  // The SVG body comes only from the pinned local icon package.
  return (
    <svg
      className="minke-vscode-file-icon"
      width={size}
      height={size}
      viewBox={props.icon.viewBox}
      preserveAspectRatio="xMidYMid meet"
      focusable="false"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: props.icon.body }}
    />
  );
}

export function FilesIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={FolderOpen} size={props.size} />;
}

export function RenderedPreviewIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={Eye} size={props.size} />;
}

export function MorePreviewIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={Ellipsis} size={props.size} />;
}

export function DirectoryIcon(
  props: DirectoryIconProps,
): ReactNode {
  const catalog = useContext(FileIconContext);
  if (catalog === undefined) {
    return <LucideIcon icon={props.expanded ? FolderOpen : Folder} size={props.size} />;
  }
  return (
    <VscodeIcon
      icon={catalog.loadFolderIcon(props.name ?? "", {
        expanded: props.expanded,
      })}
      size={props.size}
    />
  );
}

export function FileIcon(props: NamedIconProps): ReactNode {
  const catalog = useContext(FileIconContext);
  if (catalog === undefined) return <LucideIcon icon={FileText} size={props.size} />;
  return (
    <VscodeIcon
      icon={catalog.loadFileIcon(props.name ?? "")}
      size={props.size}
    />
  );
}

export function SymlinkIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={Link} size={props.size} />;
}

export function OtherFileIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={FileQuestion} size={props.size} />;
}

export function BackIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={ArrowLeft} size={props.size} />;
}

export function ForwardIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={ArrowRight} size={props.size} />;
}

export function UpIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={ArrowUp} size={props.size} />;
}

export function GitBranchIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={GitBranch} size={props.size} />;
}

export function OpenSystemIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={FileSymlink} size={props.size} />;
}

export function OpenFolderIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={FolderSymlink} size={props.size} />;
}

export function EnterDirectoryIcon(
  props: IconProps,
): ReactNode {
  return <LucideIcon icon={ChevronRight} size={props.size} />;
}

export function CollapseDirectoryIcon(
  props: IconProps,
): ReactNode {
  return <LucideIcon icon={ChevronDown} size={props.size} />;
}

export function ListModeIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={List} size={props.size} />;
}

export function TreeModeIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={FolderTree} size={props.size} />;
}

export function ClosePreviewIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={X} size={props.size} />;
}

export function SourcePreviewIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={FileCode} size={props.size} />;
}

export function DiffPreviewIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={FileDiff} size={props.size} />;
}

export function TextPreviewIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={FileText} size={props.size} />;
}

export function ImagePreviewIcon(props: IconProps): ReactNode {
  return <LucideIcon icon={Image} size={props.size} />;
}

export function UnsupportedPreviewIcon(
  props: IconProps,
): ReactNode {
  return <LucideIcon icon={Binary} size={props.size} />;
}
