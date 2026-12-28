-- resumo
SELECT COUNT(*) total, ROUND(AVG(horas_solucao),1) media_horas, ROUND(100.0*SUM(no_prazo='Sim')/COUNT(*),1) pct_prazo FROM chamados;

-- categoria
SELECT categoria, COUNT(*) total, ROUND(AVG(horas_solucao),1) media_horas, ROUND(100.0*SUM(no_prazo='Sim')/COUNT(*),1) pct_prazo FROM chamados GROUP BY categoria ORDER BY total DESC;

-- mes
SELECT substr(data,1,7) mes, COUNT(*) total FROM chamados GROUP BY mes ORDER BY mes;

