export type AvatarColor =
  | "indigo"
  | "emerald"
  | "amber"
  | "rose"
  | "sky"
  | "violet";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_color: AvatarColor | string;
  role: "member" | "moderator" | "admin";
  created_at: string;
  updated_at?: string;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

export interface CategoryWithCount extends Category {
  postCount: number;
}

export interface PaginatedPostsResult {
  posts: ForumPost[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  error: string | null;
}

export interface ActiveMember {
  id: string;
  username: string;
  display_name: string;
  avatar_color: AvatarColor | string;
  bio: string;
  postCount: number;
}

export interface ForumPost {
  id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  author_id: string;
  category_id: number;
  author: Pick<
    Profile,
    "id" | "username" | "display_name" | "avatar_color" | "role"
  >;
  category: Pick<Category, "id" | "slug" | "name">;
  commentCount: number;
  likeCount: number;
  viewerHasLiked: boolean;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author: Pick<
    Profile,
    "id" | "username" | "display_name" | "avatar_color" | "role"
  >;
}

export interface CommunityStats {
  postCount: number;
  commentCount: number;
  memberCount: number;
}

export interface TableDiagnostic {
  table: string;
  ok: boolean;
  count: number | null;
  error?: string;
}

export interface SetupDiagnostics {
  envConfigured: boolean;
  supabaseUrlHost: string | null;
  siteUrl: string;
  tables: TableDiagnostic[];
  allTablesReady: boolean;
  currentUserEmail: string | null;
}
