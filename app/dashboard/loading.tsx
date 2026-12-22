import styles from "./home.module.css";

export default function LoadingHome() {
  return (
    <div className="portal-workspace" aria-label="Завантаження головної сторінки" aria-busy="true">
      <div className={styles.home}>
        <div className="skeleton mt-4 h-10 rounded-full lg:mt-6" />
        <div className="skeleton mt-4 h-16 w-52 rounded-2xl" />
        <div className={styles.learningGrid}>
          <div className="skeleton h-[32rem] rounded-3xl sm:h-[27rem]" />
          <div className="skeleton h-80 rounded-3xl lg:h-[27rem]" />
        </div>
        <div className={styles.recommendationGrid}>
          <div className="skeleton h-52 rounded-3xl" />
          <div className="skeleton h-52 rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
