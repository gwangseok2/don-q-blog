import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllPosts, getPostBySlug } from "@/lib/api";
import markdownToHtml from "@/lib/markdownToHtml";
import Alert from "@/app/_components/alert";
import Container from "@/app/_components/container";
import Header from "@/app/_components/header";
import { PostBody } from "@/app/_components/post-body";
import { PostHeader } from "@/app/_components/post-header";
import { BLOG_NAME, getBaseUrl } from "@/lib/constants";
import Script from "next/script";
import RelatedPosts from "@/app/_components/related-posts"; // 🚨 추가
import { getPostsByCategory, pickRelatedPosts } from "@/lib/api"; // 🚨 추가

// Header 컴포넌트에서 정의된 유효한 슬러그 목록 정보를 import 합니다.
import { CATEGORY_KEYS, CategorySlug } from "@/app/_components/header";

import CoupangAdsFrame from "@/app/_components/coupang-ads-frame";
import PostInteractions from "@/app/_components/post-interactions";

export default async function Post(props: Params) {
  const params = await props.params;
  const post = getPostBySlug(params.slug);

  if (!post) {
    return notFound();
  }

  const content = await markdownToHtml(post.content || "");
  const baseUrl = getBaseUrl();
  const description = post.excerpt || post.title;

  // ------------------------------------------------------------------
  // Header 컴포넌트 Props를 위한 타입 안정성 확보 로직
  // ------------------------------------------------------------------
  const rawCategorySlug: string = post.category; // 포스트의 카테고리 슬러그 (string 타입)

  // 유효성 검사: rawCategorySlug가 CATEGORY_KEYS에 포함되는지 확인
  const isCategoryValid = Object.keys(CATEGORY_KEYS).includes(rawCategorySlug);

  // safeCategorySlug: Header에 전달할 안전한 타입 (CategorySlug | undefined)
  const safeCategorySlug: CategorySlug | undefined = isCategoryValid
    ? (rawCategorySlug as CategorySlug) // 유효하면 CategorySlug 타입으로 단언
    : undefined; // 유효하지 않으면 undefined

  // categoryName: Header에 전달할 사람이 읽을 수 있는 카테고리 이름
  const categoryName = safeCategorySlug ? CATEGORY_KEYS[safeCategorySlug] : undefined;

  // 🚨 연관 포스트 가져오기: 같은 카테고리 최신 글 2개 + 현재 글 바로 이전 글 2개
  // (최신 4개만 보여주면 오래된 글은 사이트 안에서 링크를 받지 못해서 섞어 보여줍니다)
  const relatedPosts = pickRelatedPosts(getPostsByCategory(rawCategorySlug), params.slug, 4);
  // ------------------------------------------------------------------

  return (
    <div className="w-full">
      <Script
        type="application/ld+json"
        id="schema-blog-posting"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            description,
            image: [`${baseUrl}${post.ogImage.url}`],
            author: {
              "@type": "Person",
              name: post.author.name,
            },
            datePublished: post.date,
            dateModified: post.updated || post.date,
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `${baseUrl}/posts/${params.slug}`,
            },
          }),
        }}
      />
      <Script
        type="application/ld+json"
        id="schema-breadcrumb"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "홈",
                item: baseUrl,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: categoryName || "정보",
                item: `${baseUrl}/category/${post.category}`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: post.title,
                item: `${baseUrl}/posts/${params.slug}`,
              },
            ],
          }),
        }}
      />
      <Alert preview={post.preview} />
      <Container>
        {/* safeCategorySlug와 categoryName을 Header에 전달 */}
        <Header categoryName={categoryName} categorySlug={safeCategorySlug} />
        <article className="mb-32 detail">
          <PostHeader title={post.title} coverImage={post.coverImage} date={post.date} author={post.author} />
          <PostBody content={content} />
          <div className="coupang">
            <CoupangAdsFrame
              src={
                "https://ads-partners.coupang.com/widgets.html?id=950617&template=carousel&trackingCode=AF6817558&subId=&width=1024&height=150&tsource="
              }
              width="100%"
              height="150px"
              title="쿠팡 추천 위젯"
              className="coupang-widget"
            />
          </div>
          <PostInteractions slug={params.slug} />
        </article>
        <RelatedPosts posts={relatedPosts} />
      </Container>
    </div>
  );
}

type Params = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata(props: Params): Promise<Metadata> {
  const params = await props.params;
  const post = getPostBySlug(params.slug);

  if (!post) {
    return notFound();
  }
  const siteTitle = BLOG_NAME;
  const title = `${post.title}`;
  const baseUrl = getBaseUrl();
  // 🚨 CTR 최적화: Description이 title과 같거나 너무 짧으면 excerpt를 우선적으로 사용하고, 최대 160자까지 풍부하게 제공
  const description = post.excerpt && post.excerpt.length > 30
    ? post.excerpt
    : `${post.title} - ${BLOG_NAME}에서 제공하는 심도 있는 분석과 핵심 정보를 확인하세요.`;
  const url = `${baseUrl}/posts/${post.slug}`;

  return {
    // 맛집 글은 " | 돈큐의 투자 인사이트" 접미사가 주제와 안 맞고 검색 결과 제목을 길게 만들어서 빼고 글 제목만 씀
    title: post.category === "food-review" ? { absolute: title } : title,
    description,

    // 캐노니컬
    alternates: {
      canonical: url,
    },

    // 로봇
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },

    openGraph: {
      type: "article",
      url,
      title,
      description,
      siteName: siteTitle,
      locale: "ko_KR",
      images: [
        {
          url: `${baseUrl}${post.ogImage.url}`,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [
        {
          url: `${baseUrl}${post.ogImage.url}`,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
  };
}

export async function generateStaticParams() {
  const posts = getAllPosts();

  return posts.map((post) => ({
    slug: post.slug,
  }));
}
