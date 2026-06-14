import { useState } from "react";
import { Form } from "react-router";
import { CommentForm } from "./CommentForm";

export interface CommentAuthor {
  id: string;
  displayName: string;
  username: string;
  avatar: string | null;
}

export interface CommentItem {
  id: string;
  /** 原始 markdown（编辑时用） */
  content?: string;
  /** 服务端预编译的 HTML（展示时用，已 sanitize） */
  contentHtml?: string;
  createdAt: string;
  author: CommentAuthor;
  parentId: string | null;
  /** 嵌套子评论（仅 server-side 构建的树里存在） */
  replies?: CommentItem[];
}

/** 最大嵌套深度（超过则拍平到顶层） */
const MAX_DEPTH = 3;

export function CommentList({
  comments,
  currentUserId,
  isAdmin,
  postSlug,
}: {
  comments: CommentItem[];
  currentUserId: string | null;
  isAdmin: boolean;
  postSlug: string;
}) {
  if (comments.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
        还没有评论，来抢沙发？
      </p>
    );
  }

  return (
    <ul className="space-y-6">
      {comments.map((c) => (
        <CommentNode
          key={c.id}
          comment={c}
          depth={0}
          currentUserId={currentUserId}
          isAdmin={isAdmin}
          postSlug={postSlug}
        />
      ))}
    </ul>
  );
}

function CommentNode({
  comment,
  depth,
  currentUserId,
  isAdmin,
  postSlug,
}: {
  comment: CommentItem;
  depth: number;
  currentUserId: string | null;
  isAdmin: boolean;
  postSlug: string;
}) {
  const [replying, setReplying] = useState(false);
  const [showReplies, setShowReplies] = useState(true);
  const initial = comment.author.displayName[0]?.toUpperCase() ?? "?";

  return (
    <li
      className={depth > 0 ? "ml-6 border-l-2 border-gray-100 pl-4 dark:border-gray-800" : ""}
    >
      <div className="flex gap-3">
        {/* 头像 */}
        {comment.author.avatar ? (
          <img
            src={comment.author.avatar}
            alt={comment.author.displayName}
            className="h-9 w-9 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-100 font-medium text-accent-700 dark:bg-accent-950 dark:text-accent-300">
            {initial}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="mb-1 flex flex-wrap items-baseline gap-2 text-sm">
            <span className="font-medium">{comment.author.displayName}</span>
            <span className="text-xs text-gray-500">@{comment.author.username}</span>
            <span className="text-xs text-gray-400">
              · {new Date(comment.createdAt).toLocaleString("zh-CN")}
            </span>
            {depth > 0 && (
              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500 dark:bg-gray-800">
                回复
              </span>
            )}
          </div>
          {comment.contentHtml ? (
            <div
              className="prose prose-sm prose-gray max-w-none text-sm dark:prose-invert prose-a:text-accent-600 prose-a:no-underline hover:prose-a:underline prose-code:before:content-none prose-code:after:content-none prose-pre:bg-gray-100 prose-pre:text-xs dark:prose-pre:bg-gray-800"
              dangerouslySetInnerHTML={{ __html: comment.contentHtml }}
            />
          ) : (
            <p className="whitespace-pre-wrap text-sm">{comment.content}</p>
          )}

          {/* 操作行 */}
          <div className="mt-1.5 flex items-center gap-3 text-xs">
            {currentUserId && depth < MAX_DEPTH && (
              <button
                type="button"
                onClick={() => setReplying((r) => !r)}
                className="text-accent-600 hover:underline dark:text-accent-400"
              >
                {replying ? "取消回复" : "↩ 回复"}
              </button>
            )}
            {comment.replies && comment.replies.length > 0 && (
              <button
                type="button"
                onClick={() => setShowReplies((s) => !s)}
                className="text-gray-500 hover:underline"
              >
                {showReplies ? "收起" : `展开 ${comment.replies.length} 条回复`}
              </button>
            )}
            {(currentUserId === comment.author.id || isAdmin) && (
              <Form
                method="post"
                action={`/posts/${postSlug}?index`}
                className="inline"
                onSubmit={(e) => {
                  if (!confirm("确认删除这条评论？")) e.preventDefault();
                }}
              >
                <input type="hidden" name="_intent" value="deleteComment" />
                <input type="hidden" name="commentId" value={comment.id} />
                <button type="submit" className="text-red-600 hover:underline">
                  删除
                </button>
              </Form>
            )}
          </div>

          {/* 回复表单 */}
          {replying && (
            <div className="mt-2">
              <ReplyForm
                postSlug={postSlug}
                parentId={comment.id}
                onCancel={() => setReplying(false)}
                onSent={() => setReplying(false)}
              />
            </div>
          )}
        </div>
      </div>

      {/* 嵌套子评论 */}
      {showReplies && comment.replies && comment.replies.length > 0 && (
        <ul className="mt-3 space-y-4">
          {comment.replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              postSlug={postSlug}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function ReplyForm({
  postSlug,
  parentId,
  onCancel,
  onSent,
}: {
  postSlug: string;
  parentId: string;
  onCancel: () => void;
  onSent: () => void;
}) {
  // 直接复用 CommentForm 组件：传 action + parentId + onSent
  return (
    <div className="space-y-2">
      <CommentForm
        postId={postSlug}
        loggedIn={true}
        placeholder="写下你的回复…"
        autoFocus={true}
        action={`/posts/${postSlug}?index`}
        parentId={parentId}
        onSent={onSent}
      />
      <button
        type="button"
        onClick={onCancel}
        className="rounded-md border border-gray-300 px-3 py-1 text-xs text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
      >
        取消
      </button>
    </div>
  );
}