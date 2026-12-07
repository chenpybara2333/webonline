import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSiteUrl, getSupabaseConfig } from "@/lib/supabase/config";
import {
  DEMO_CATEGORIES,
  DEMO_COMMENTS,
  DEMO_POSTS,
  DEMO_PROFILES,
  DEMO_STATS,
} from "./demo-data";
import type {
  Category,
  CommunityStats,
  ForumPost,
  PostComment,
  Profile,
  SetupDiagnostics,
  TableDiagnostic,
} from "./types";

function unwrapOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function getCurrentUserWithProfile(): Promise<{
  user: User | null;
  profile: Profile | null;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { user: null, profile: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, profile: null };
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  if (existingProfile) {
    return { user, profile: existingProfile };
  }

  // 如果用户在执行 SQL 迁移前就已注册，这里自动补建一条默认 Profile
  const fallbackBase = (
    (user.user_metadata?.username as string | undefined) ??
    user.email?.split("@")[0] ??
    "member"
  )
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 18);

  const fallbackUsername = `${fallbackBase || "user"}_${user.id.slice(0, 5)}`;
  const fallbackDisplayName =
    (user.user_metadata?.display_name as string | undefined)?.trim() ||
    fallbackBase ||
    "社区成员";

  const { data: createdProfile } = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      username: fallbackUsername,
      display_name: fallbackDisplayName.slice(0, 40),
      avatar_color: "indigo",
    })
    .select("*")
    .maybeSingle<Profile>();

  return { user, profile: createdProfile ?? null };
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return DEMO_CATEGORIES;
  }

  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, description, sort_order")
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data as Category[];
}

export interface ListPostsOptions {
  categorySlug?: string;
  query?: string;
  sort?: "latest" | "popular";
  currentUserId?: string | null;
}

interface RawPostRow {
  id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  author_id: string;
  category_id: number;
  author:
    | Pick<Profile, "id" | "username" | "display_name" | "avatar_color" | "role">
    | Pick<Profile, "id" | "username" | "display_name" | "avatar_color" | "role">[]
    | null;
  category:
    | Pick<Category, "id" | "slug" | "name">
    | Pick<Category, "id" | "slug" | "name">[]
    | null;
  comments: { id: string }[] | null;
  post_likes: { user_id: string }[] | null;
}

function mapRawPost(row: RawPostRow, currentUserId?: string | null): ForumPost {
  const author = unwrapOne(row.author) ?? {
    id: row.author_id,
    username: "member",
    display_name: "匿名成员",
    avatar_color: "indigo",
    role: "member" as const,
  };

  const category = unwrapOne(row.category) ?? {
    id: row.category_id,
    slug: "general",
    name: "综合讨论",
  };

  const likes = row.post_likes ?? [];
  const comments = row.comments ?? [];

  return {
    id: row.id,
    title: row.title,
    content: row.content,
    is_pinned: row.is_pinned,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author_id: row.author_id,
    category_id: row.category_id,
    author,
    category,
    commentCount: comments.length,
    likeCount: likes.length,
    viewerHasLiked: Boolean(
      currentUserId && likes.some((like) => like.user_id === currentUserId)
    ),
  };
}

export async function getPosts(options: ListPostsOptions = {}): Promise<{
  posts: ForumPost[];
  error: string | null;
}> {
  const { categorySlug, query, sort = "latest", currentUserId } = options;
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    let posts = [...DEMO_POSTS];
    if (categorySlug && categorySlug !== "all") {
      posts = posts.filter((p) => p.category.slug === categorySlug);
    }
    if (query?.trim()) {
      const lower = query.trim().toLowerCase();
      posts = posts.filter(
        (p) =>
          p.title.toLowerCase().includes(lower) ||
          p.content.toLowerCase().includes(lower)
      );
    }
    if (sort === "popular") {
      posts.sort(
        (a, b) =>
          Number(b.is_pinned) - Number(a.is_pinned) ||
          b.likeCount - a.likeCount ||
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
    return { posts, error: null };
  }

  let categoryIdFilter: number | null = null;
  if (categorySlug && categorySlug !== "all") {
    const { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", categorySlug)
      .maybeSingle<{ id: number }>();
    if (!cat) {
      return { posts: [], error: null };
    }
    categoryIdFilter = cat.id;
  }

  let dbQuery = supabase
    .from("posts")
    .select(
      `
      id,
      title,
      content,
      is_pinned,
      created_at,
      updated_at,
      author_id,
      category_id,
      author:profiles!posts_author_id_fkey(id, username, display_name, avatar_color, role),
      category:categories!posts_category_id_fkey(id, slug, name),
      comments(id),
      post_likes(user_id)
      `
    )
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);

  if (categoryIdFilter !== null) {
    dbQuery = dbQuery.eq("category_id", categoryIdFilter);
  }

  if (query?.trim()) {
    const safeTerm = query.trim().replace(/[,%]/g, " ");
    dbQuery = dbQuery.or(`title.ilike.%${safeTerm}%,content.ilike.%${safeTerm}%`);
  }

  const { data, error } = await dbQuery;

  if (error) {
    return {
      posts: [],
      error: error.message,
    };
  }

  const mapped = ((data ?? []) as unknown as RawPostRow[]).map((row) =>
    mapRawPost(row, currentUserId)
  );

  if (sort === "popular") {
    mapped.sort(
      (a, b) =>
        Number(b.is_pinned) - Number(a.is_pinned) ||
        b.likeCount - a.likeCount ||
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  return { posts: mapped, error: null };
}

interface RawCommentRow {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author:
    | Pick<Profile, "id" | "username" | "display_name" | "avatar_color" | "role">
    | Pick<Profile, "id" | "username" | "display_name" | "avatar_color" | "role">[]
    | null;
}

export async function getPostWithComments(
  postId: string,
  currentUserId?: string | null
): Promise<{
  post: ForumPost | null;
  comments: PostComment[];
}> {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    const demoPost = DEMO_POSTS.find((p) => p.id === postId) ?? null;
    return {
      post: demoPost,
      comments: demoPost ? (DEMO_COMMENTS[demoPost.id] ?? []) : [],
    };
  }

  const { data: postRow } = await supabase
    .from("posts")
    .select(
      `
      id,
      title,
      content,
      is_pinned,
      created_at,
      updated_at,
      author_id,
      category_id,
      author:profiles!posts_author_id_fkey(id, username, display_name, avatar_color, role),
      category:categories!posts_category_id_fkey(id, slug, name),
      comments(id),
      post_likes(user_id)
      `
    )
    .eq("id", postId)
    .maybeSingle();

  if (!postRow) {
    return { post: null, comments: [] };
  }

  const { data: commentRows } = await supabase
    .from("comments")
    .select(
      `
      id,
      post_id,
      author_id,
      content,
      created_at,
      updated_at,
      author:profiles!comments_author_id_fkey(id, username, display_name, avatar_color, role)
      `
    )
    .eq("post_id", postId)
    .order("created_at", { ascending: true });

  const comments: PostComment[] = (
    (commentRows ?? []) as unknown as RawCommentRow[]
  ).map((row) => ({
    id: row.id,
    post_id: row.post_id,
    author_id: row.author_id,
    content: row.content,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author: unwrapOne(row.author) ?? {
      id: row.author_id,
      username: "member",
      display_name: "匿名成员",
      avatar_color: "indigo",
      role: "member",
    },
  }));

  return {
    post: mapRawPost(postRow as unknown as RawPostRow, currentUserId),
    comments,
  };
}

export async function getUserProfileByUsername(
  username: string
): Promise<Profile | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return DEMO_PROFILES.find((p) => p.username === username) ?? null;
  }

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle<Profile>();

  return data ?? null;
}

export async function getPostsByAuthor(
  authorId: string,
  currentUserId?: string | null
): Promise<ForumPost[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return DEMO_POSTS.filter((p) => p.author_id === authorId);
  }

  const { data } = await supabase
    .from("posts")
    .select(
      `
      id,
      title,
      content,
      is_pinned,
      created_at,
      updated_at,
      author_id,
      category_id,
      author:profiles!posts_author_id_fkey(id, username, display_name, avatar_color, role),
      category:categories!posts_category_id_fkey(id, slug, name),
      comments(id),
      post_likes(user_id)
      `
    )
    .eq("author_id", authorId)
    .order("created_at", { ascending: false })
    .limit(30);

  return ((data ?? []) as unknown as RawPostRow[]).map((row) =>
    mapRawPost(row, currentUserId)
  );
}

export async function getCommunityStats(): Promise<CommunityStats> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return DEMO_STATS;
  }

  const [postsRes, commentsRes, profilesRes] = await Promise.all([
    supabase.from("posts").select("id", { count: "exact", head: true }),
    supabase.from("comments").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
  ]);

  return {
    postCount: postsRes.count ?? 0,
    commentCount: commentsRes.count ?? 0,
    memberCount: profilesRes.count ?? 0,
  };
}

export async function runSetupDiagnostics(): Promise<SetupDiagnostics> {
  const config = getSupabaseConfig();
  const siteUrl = getSiteUrl();

  if (!config) {
    return {
      envConfigured: false,
      supabaseUrlHost: null,
      siteUrl,
      tables: [],
      allTablesReady: false,
      currentUserEmail: null,
    };
  }

  let supabaseUrlHost: string | null = null;
  try {
    supabaseUrlHost = new URL(config.url).host;
  } catch {
    supabaseUrlHost = config.url;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      envConfigured: false,
      supabaseUrlHost,
      siteUrl,
      tables: [],
      allTablesReady: false,
      currentUserEmail: null,
    };
  }

  const tableNames = [
    "profiles",
    "categories",
    "posts",
    "comments",
    "post_likes",
  ] as const;

  const [tableResults, userRes] = await Promise.all([
    Promise.all(
      tableNames.map(async (table): Promise<TableDiagnostic> => {
        const { count, error } = await supabase
          .from(table)
          .select("*", { count: "exact" })
          .limit(1);
        const ok = !error && count !== null;
        return {
          table,
          ok,
          count: ok ? count : null,
          error: error?.message,
        };
      })
    ),
    supabase.auth.getUser(),
  ]);

  return {
    envConfigured: true,
    supabaseUrlHost,
    siteUrl,
    tables: tableResults,
    allTablesReady: tableResults.every((item) => item.ok),
    currentUserEmail: userRes.data.user?.email ?? null,
  };
}
