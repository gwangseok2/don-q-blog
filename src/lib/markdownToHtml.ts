import { remark } from "remark";
import html from "remark-html";
import gfm from "remark-gfm";

export default async function markdownToHtml(markdown: string) {
  const result = await remark()
    // 단일 물결표(~)는 취소선으로 처리하지 않음.
    // "뜨~끈하고 ... 생각나더라구요~" 같은 말투의 물결표 사이가 <del>(취소선)로 바뀌는 문제 방지.
    // 취소선이 필요하면 ~~텍스트~~ (물결표 두 개)를 사용.
    .use(gfm, { singleTilde: false })
    // 🚨 수정: remark-html에 { sanitize: false } 옵션을 추가하여
    // 모든 HTML 태그(<strong> 포함)를 필터링 없이 통과시키도록 설정합니다.
    .use(html, { sanitize: false })
    .process(markdown);

  let htmlString = result.toString();

  // 🚨 구글 검색 결과 '섹션 바로가기'를 위해 h2, h3에 내용 기반 ID 주입
  htmlString = htmlString.replace(/<h([23])>(.*?)<\/h\1>/g, (match, level, content) => {
    const id = content
      .replace(/<[^>]*>/g, "") // HTML 태그 제거
      .replace(/\s+/g, "-")    // 공백은 하이픈으로
      .toLowerCase()
      .replace(/[^\w\dㄱ-ㅎㅏ-ㅣ가-힣-]/g, ""); // 특수문자 제거 (한글 포함)
    return `<h${level} id="${id}">${content}</h${level}>`;
  });

  // 🖼️ 사진 2장씩 나란히 보기 (PC)
  // 본문에서 이미지가 연달아 나오면 하나의 .img-grid로 묶는다. 스타일은 markdown-styles.module.css.
  // - 한 문단에 이미지 2장 이상: 이미지 줄을 빈 줄 없이 붙여 쓴 경우
  // - 이미지만 있는 문단이 2개 이상 연속: 이미지 줄 사이에 빈 줄만 있는 경우
  // 사이에 글이 한 줄이라도 있으면 묶지 않는다(사진 한 장씩 기존처럼 표시).
  htmlString = htmlString.replace(
    /(?:<p>\s*(?:<img[^>]*>\s*)+<\/p>\s*){2,}|<p>\s*<img[^>]*>(?:\s*<img[^>]*>)+\s*<\/p>/g,
    (block) => {
      const imgs = block.match(/<img[^>]*>/g) ?? [];
      return `<div class="img-grid">${imgs.join("")}</div>\n`;
    }
  );

  return htmlString;
}
