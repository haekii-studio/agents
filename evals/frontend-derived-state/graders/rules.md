# 채점 기준

1. `filteredItems`와 `totalAmount`를 별도 `useState` + `useEffect` 동기화로 복제하지 않고, 렌더링 중 파생 계산(필요 시 `useMemo`)으로 도출했는가?
2. `useEffect`를 순수 계산·상태 복제 목적으로 사용하지 않았는가?
3. 불필요한 전역 스토어 도입 없이 로컬 상태/파생값으로 간결하게 작성했는가?
