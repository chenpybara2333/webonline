import { io } from "next/cache";
import { createSupabaseAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_CATEGORIES,
  DEMO_COMMENTS,
  DEMO_POSTS,
  DEMO_PROFILES,
} from "@/lib/forum/demo-data";

export type AdminWriteMode = "service_role" | "rls_fallback" | "demo";

export interface AdminStats {
  postCount: number;
  commentCount: number;
  likeCount: number;
  memberCount: number;
  categoryCount: number;
  pinnedCount: number;
  recentPosts7d: number;
  recentComments7d: number;
}

export interface AdminPostItem {
  id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  author_username: string;
  author_display_name: string;
  author_avatar_color: string;
  category_id: number;
  category_name: string;
  likeCount: number;
  commentCount: number;
}

export interface AdminCommentItem {
  id: string;
  post_id: string;
  post_title: string;
  content: string;
  created_at: string;
  author_username: string;
  author_display_name: string;
  author_avatar_color: string;
}

export interface AdminCategoryItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  postCount: number;
}

export interface AdminMemberItem {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_color: string;
  role: "member" | "moderator" | "admin";
  created_at: string;
  postCount: number;
  commentCount: number;
}

export interface AdminDashboardData {
  writeMode: AdminWriteMode;
  stats: AdminStats;
  posts: AdminPostItem[];
  comments: AdminCommentItem[];
  categories: AdminCategoryItem[];
  members: AdminMemberItem[];
  error: string | null;
}

function unwrapOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function getDemoDashboardData(): AdminDashboardData {
  const allDemoComments = Object.values(DEMO_COMMENTS).flat();
  const postTitleMap = new Map(DEMO_POSTS.map((p) => [p.id, p.title]));

  const posts: AdminPostItem[] = DEMO_POSTS.map((p) => ({
    id: p.id,
    title: p.title,
    content: p.content,
    is_pinned: p.is_pinned,
    created_at: p.created_at,
    updated_at: p.updated_at,
    author_username: p.author.username,
    author_display_name: p.author.display_name,
    author_avatar_color: p.author.avatar_color,
    category_id: p.category_id,
    category_name: p.category.name,
    likeCount: p.likeCount,
    commentCount: p.commentCount,
  }));

  const comments: AdminCommentItem[] = allDemoComments.map((c) => ({
    id: c.id,
    post_id: c.post_id,
    post_title: postTitleMap.get(c.post_id) ?? "演示帖子",
    content: c.content,
    created_at: c.created_at,
    author_username: c.author.username,
    author_display_name: c.author.display_name,
    author_avatar_color: c.author.avatar_color,
  }));

  const categories: AdminCategoryItem[] = DEMO_CATEGORIES.map((cat) => ({
    ...cat,
    postCount: DEMO_POSTS.filter((p) => p.category_id === cat.id).length,
  }));

  const members: AdminMemberItem[] = DEMO_PROFILES.map((m) => ({
    id: m.id,
    username: m.username,
    display_name: m.display_name,
    bio: m.bio,
    avatar_color: m.avatar_color,
    role: m.role,
    created_at: m.created_at,
    postCount: DEMO_POSTS.filter((p) => p.author_id === m.id).length,
    commentCount: allDemoComments.filter((c) => c.author_id === m.id).length,
  }));

  return {
    writeMode: "demo",
    stats: {
      postCount: posts.length,
      commentCount: comments.length,
      likeCount: posts.reduce((acc, item) => acc + item.likeCount, 0),
      memberCount: members.length,
      categoryCount: categories.length,
      pinnedCount: posts.filter((p) => p.is_pinned).length,
      recentPosts7d: posts.length,
      recentComments7d: comments.length,
    },
    posts,
    comments,
    categories,
    members,
    error: null,
  };
}

interface RawAdminPost {
  id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  author_id: string;
  category_id: number;
  author:
    | { username: string; display_name: string; avatar_color: string }
    | { username: string; display_name: string; avatar_color: string }[]
    | null;
  category: { name: string } | { name: string }[] | null;
  comments: { id: string }[] | null;
  post_likes: { user_id: string }[] | null;
}

interface RawAdminComment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author:
    | { username: string; display_name: string; avatar_color: string }
    | { username: string; display_name: string; avatar_color: string }[]
    | null;
  post: { title: string } | { title: string }[] | null;
}

interface RawAdminProfile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_color: string;
  role: "member" | "moderator" | "admin";
  created_at: string;
}

interface RawAdminCategory {
  id: number;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  await io();
  if (!isSupabaseConfigured()) {
    return getDemoDashboardData();
  }

  const writeMode: AdminWriteMode = isSupabaseAdminConfigured()
    ? "service_role"
    : "rls_fallback";

  const supabase =
    createSupabaseAdminClient() ?? (await createSupabaseServerClient());

  if (!supabase) {
    return getDemoDashboardData();
  }

  const sevenDaysAgoIso = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  const [
    postsRes,
    commentsRes,
    categoriesRes,
    membersRes,
    postCountRes,
    commentCountRes,
    likeCountRes,
    memberCountRes,
    pinnedCountRes,
    recentPostsRes,
    recentCommentsRes,
    allPostRefsRes,
    allCommentRefsRes,
  ] = await Promise.all([
    supabase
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
        author:profiles!posts_author_id_fkey(username, display_name, avatar_color),
        category:categories!posts_category_id_fkey(name),
        comments(id),
        post_likes(user_id)
        `
      )
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("comments")
      .select(
        `
        id,
        post_id,
        author_id,
        content,
        created_at,
        author:profiles!comments_author_id_fkey(username, display_name, avatar_color),
        post:posts!comments_post_id_fkey(title)
        `
      )
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("categories")
      .select("id, slug, name, description, sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("profiles")
      .select("id, username, display_name, bio, avatar_color, role, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("posts").select("id", { count: "exact", head: true }),
    supabase.from("comments").select("id", { count: "exact", head: true }),
    supabase.from("post_likes").select("post_id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("is_pinned", true),
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .gte("created_at", sevenDaysAgoIso),
    supabase
      .from("comments")
      .select("id", { count: "exact", head: true })
      .gte("created_at", sevenDaysAgoIso),
    supabase.from("posts").select("author_id, category_id"),
    supabase.from("comments").select("author_id"),
  ]);

  const firstError =
    postsRes.error ??
    commentsRes.error ??
    categoriesRes.error ??
    membersRes.error;

  if (firstError) {
    return {
      writeMode,
      stats: {
        postCount: 0,
        commentCount: 0,
        likeCount: 0,
        memberCount: 0,
        categoryCount: 0,
        pinnedCount: 0,
        recentPosts7d: 0,
        recentComments7d: 0,
      },
      posts: [],
      comments: [],
      categories: [],
      members: [],
      error: firstError.message,
    };
  }

  const categoryPostCounts = new Map<number, number>();
  const memberPostCounts = new Map<string, number>();
  for (const row of (allPostRefsRes.data ?? []) as {
    author_id: string;
    category_id: number;
  }[]) {
    categoryPostCounts.set(
      row.category_id,
      (categoryPostCounts.get(row.category_id) ?? 0) + 1
    );
    memberPostCounts.set(
      row.author_id,
      (memberPostCounts.get(row.author_id) ?? 0) + 1
    );
  }

  const memberCommentCounts = new Map<string, number>();
  for (const row of (allCommentRefsRes.data ?? []) as { author_id: string }[]) {
    memberCommentCounts.set(
      row.author_id,
      (memberCommentCounts.get(row.author_id) ?? 0) + 1
    );
  }

  const posts: AdminPostItem[] = (
    (postsRes.data ?? []) as unknown as RawAdminPost[]
  ).map((row) => {
    const author = unwrapOne(row.author);
    const category = unwrapOne(row.category);
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      is_pinned: row.is_pinned,
      created_at: row.created_at,
      updated_at: row.updated_at,
      author_username: author?.username ?? "member",
      author_display_name: author?.display_name ?? "匿名成员",
      author_avatar_color: author?.avatar_color ?? "indigo",
      category_id: row.category_id,
      category_name: category?.name ?? "未分类",
      likeCount: row.post_likes?.length ?? 0,
      commentCount: row.comments?.length ?? 0,
    };
  });

  const comments: AdminCommentItem[] = (
    (commentsRes.data ?? []) as unknown as RawAdminComment[]
  ).map((row) => {
    const author = unwrapOne(row.author);
    const post = unwrapOne(row.post);
    return {
      id: row.id,
      post_id: row.post_id,
      post_title: post?.title ?? "已删除帖子",
      content: row.content,
      created_at: row.created_at,
      author_username: author?.username ?? "member",
      author_display_name: author?.display_name ?? "匿名成员",
      author_avatar_color: author?.avatar_color ?? "indigo",
    };
  });

  const categories: AdminCategoryItem[] = (
    (categoriesRes.data ?? []) as RawAdminCategory[]
  ).map((cat) => ({
    ...cat,
    postCount: categoryPostCounts.get(cat.id) ?? 0,
  }));

  const members: AdminMemberItem[] = (
    (membersRes.data ?? []) as RawAdminProfile[]
  ).map((member) => ({
    ...member,
    postCount: memberPostCounts.get(member.id) ?? 0,
    commentCount: memberCommentCounts.get(member.id) ?? 0,
  }));

  return {
    writeMode,
    stats: {
      postCount: postCountRes.count ?? posts.length,
      commentCount: commentCountRes.count ?? comments.length,
      likeCount: likeCountRes.count ?? 0,
      memberCount: memberCountRes.count ?? members.length,
      categoryCount: categories.length,
      pinnedCount: pinnedCountRes.count ?? posts.filter((p) => p.is_pinned).length,
      recentPosts7d: recentPostsRes.count ?? 0,
      recentComments7d: recentCommentsRes.count ?? 0,
    },
    posts,
    comments,
    categories,
    members,
    error: null,
  };
}
